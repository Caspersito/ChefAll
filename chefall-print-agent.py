#!/usr/bin/env python3
"""ChefAll: puente ESC/POS local. Python 3.9+, sin dependencias.
Ejecutar primero: python chefall-print-agent.py --setup
Luego mantener abierto: python chefall-print-agent.py
"""
import argparse, getpass, json, os, socket, subprocess, tempfile, textwrap, time, urllib.request, urllib.error, uuid
from pathlib import Path
from urllib.parse import urlsplit
BASE=Path.home()/'.chefall-print'
CONFIG=BASE/'config.json'
JOURNAL=BASE/'journal.json'
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs): return None

def save(path,data):
    path.parent.mkdir(parents=True,exist_ok=True)
    os.chmod(path.parent,0o700)
    fd,tmp=tempfile.mkstemp(dir=path.parent)
    try:
        with os.fdopen(fd,'w',encoding='utf-8') as f:
            json.dump(data,f,ensure_ascii=False); f.flush(); os.fsync(f.fileno())
        os.replace(tmp,path); os.chmod(path,0o600)
    finally:
        if os.path.exists(tmp): os.unlink(tmp)

def api(config,body=None):
    req=urllib.request.Request(config['site']+'/api/lab-print-agent?restaurant=laboratorio',data=json.dumps(body).encode() if body else None,headers={'Authorization':'Bearer '+config['token'],'Content-Type':'application/json'})
    with urllib.request.build_opener(NoRedirect()).open(req,timeout=15) as r: return json.load(r)

def receipt(job,width=42):
    def wrap(value): return textwrap.wrap(''.join(c for c in str(value) if c>=' ' and c!='\x7f'),width=width) or ['']
    title='ANULACION / NO PREPARAR' if job['kind']=='cancellation' else 'COPIA - NO DUPLICAR PREPARACION' if job.get('originalId') else 'COMANDA'
    out=['CHEFALL - LABORATORIO',title,job['tableLabel'],job['station'].upper(),time.strftime('%d/%m/%Y %H:%M',time.localtime(job['createdAt']/1000)),'#'+job['id'][-8:]]
    out+=wrap('Garzon: '+job['server'])+[str(job['guests'])+' comensales','-'*width]
    for line in job['lines']:
        out+=wrap(str(line['quantity'])+' x '+line['name'])+wrap('Tiempo: '+line['course'])
        if line.get('note'): out+=wrap('NOTA: '+line['note'])
        if line.get('reason'): out+=wrap('ANULADO: '+line['reason'])
        out+=['']
    out+=['-'*width,'SERVICIO DE PRUEBA','','','']
    return b'\x1b@\x1bt\x13'+'\n'.join(out).encode('cp858',errors='replace')+b'\n\x1dV\x01'

def windows_raw(name,data):
    import ctypes
    from ctypes import wintypes as w
    class DOCINFO(ctypes.Structure): _fields_=[('name',w.LPWSTR),('output',w.LPWSTR),('datatype',w.LPWSTR)]
    p=ctypes.WinDLL('winspool.drv',use_last_error=True)
    p.OpenPrinterW.argtypes=[w.LPWSTR,ctypes.POINTER(w.HANDLE),ctypes.c_void_p]
    p.StartDocPrinterW.argtypes=[w.HANDLE,w.DWORD,ctypes.POINTER(DOCINFO)];p.StartDocPrinterW.restype=w.DWORD
    p.WritePrinter.argtypes=[w.HANDLE,ctypes.c_void_p,w.DWORD,ctypes.POINTER(w.DWORD)]
    p.StartPagePrinter.argtypes=p.EndPagePrinter.argtypes=p.EndDocPrinter.argtypes=p.ClosePrinter.argtypes=[w.HANDLE]
    h=w.HANDLE()
    if not p.OpenPrinterW(name,ctypes.byref(h),None): raise ctypes.WinError(ctypes.get_last_error())
    try:
        if not p.StartDocPrinterW(h,1,ctypes.byref(DOCINFO('ChefAll comanda',None,'RAW'))): raise ctypes.WinError(ctypes.get_last_error())
        try:
            if not p.StartPagePrinter(h): raise ctypes.WinError(ctypes.get_last_error())
            written=w.DWORD();buf=ctypes.create_string_buffer(data)
            if not p.WritePrinter(h,buf,len(data),ctypes.byref(written)) or written.value!=len(data): raise OSError('Recepcion incompleta.')
            p.EndPagePrinter(h)
        finally: p.EndDocPrinter(h)
    finally: p.ClosePrinter(h)

def dispatch(dest,data):
    if dest['kind']=='tcp':
        with socket.create_connection((dest['host'],dest.get('port',9100)),timeout=10) as p: p.sendall(data)
    elif dest['kind']=='windows': windows_raw(dest['name'],data)
    elif dest['kind']=='cups':
        fd,name=tempfile.mkstemp(suffix='.escpos')
        try:
            with os.fdopen(fd,'wb') as f: f.write(data)
            subprocess.run(['lp','-d',dest['name'],'-o','raw',name],check=True,capture_output=True,timeout=20)
        finally: os.unlink(name)
    else: raise ValueError('Destino no valido.')

def setup():
    print('ChefAll - impresora termica ESC/POS del laboratorio')
    site=input('Direccion de ChefAll (https://...): ').strip().rstrip('/');u=urlsplit(site)
    if u.scheme!='https' or not u.netloc or u.path or u.query or u.fragment or u.username: raise ValueError('Indica solamente el origen HTTPS.')
    c={'site':site,'token':getpass.getpass('Codigo de conexion de Impresion: ').strip(),'destinations':{}}
    api(c)
    shared=input('Una impresora para todos los cuartos? [S/n]: ').lower().strip()!='n'
    for station in (['default'] if shared else ['Frío','Caliente','Barra']):
        print('Destino:',station);kind=input('Tipo tcp (red), windows o cups (Linux/Mac): ').strip().lower()
        if kind=='tcp': d={'kind':kind,'host':input('IP local de impresora: ').strip(),'port':int(input('Puerto [9100]: ').strip() or 9100)}
        elif kind in ['windows','cups']: d={'kind':kind,'name':input('Nombre exacto de impresora instalada: ').strip()}
        else: raise ValueError('Tipo no valido.')
        d['width']=32 if input('Ancho 58 o 80 mm [80]: ').strip()=='58' else 42;c['destinations'][station]=d
    save(CONFIG,c);print('Configurado. Ejecuta este archivo sin --setup y manten el equipo encendido.')

def acknowledge(c,item,ok,error=''):
    api(c,{'action':'result','job':item['id'],'claimId':item['claimId'],'ok':ok,'error':error[:200]})

def cycle(c,journal):
    for key,item in list(journal.items()):
        if item['phase']=='done': continue
        try: acknowledge(c,item,item['phase']=='submitted','Impresion interrumpida. Revisa el papel antes de pedir copia.')
        except urllib.error.HTTPError as error:
            if error.code not in [404,409]: raise
        item['phase']='done';save(JOURNAL,journal)
    for pending in api(c)['jobs']:
        key=pending['id']
        if key in journal: continue
        dest=c['destinations'].get(pending['station'],c['destinations'].get('default'))
        if not dest: continue
        item={'id':key,'claimId':str(uuid.uuid4()),'phase':'claiming'}
        job=api(c,{'action':'claim','job':key,'claimId':item['claimId']})['job']
        journal[key]=item;save(JOURNAL,journal)
        try:
            item['phase']='printing';save(JOURNAL,journal)
            dispatch(dest,receipt(job,dest.get('width',42)))
            item['phase']='submitted';save(JOURNAL,journal)
        except Exception:
            item['phase']='error';save(JOURNAL,journal)
            acknowledge(c,item,False,'Recepcion incompleta o desconocida. Revisa conexion y papel antes de reintentar.')
        else: acknowledge(c,item,True)
        item['phase']='done';save(JOURNAL,journal)
        print(time.strftime('%H:%M:%S'),job['tableLabel'],job['station'],'procesada')
    if len(journal)>1000:
        done=[k for k,v in journal.items() if v['phase']=='done']
        for key in done[:-500]: del journal[key]
        save(JOURNAL,journal)

def main():
    a=argparse.ArgumentParser(description=__doc__);a.add_argument('--setup',action='store_true');args=a.parse_args()
    if args.setup: setup();return
    c=json.loads(CONFIG.read_text(encoding='utf-8'));journal=json.loads(JOURNAL.read_text(encoding='utf-8')) if JOURNAL.exists() else {}
    print('ChefAll: revisando cola cada 3 segundos. Ctrl+C para detener.')
    while True:
        try: cycle(c,journal)
        except urllib.error.HTTPError as e:
            print('Conexion rechazada o comanda ocupada. HTTP',e.code,'(sin reimpresion automatica).')
            if e.code in [401,403]: print('Genera otro codigo y ejecuta --setup.');return
        except Exception as e: print('Revisar conexion:',type(e).__name__,'(pedido digital conservado).')
        time.sleep(3)
if __name__=='__main__':
    try: main()
    except KeyboardInterrupt: print('\nPuente detenido.')
