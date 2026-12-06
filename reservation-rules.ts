export type Zone = 'salon' | 'terraza';
export const zones: {id: Zone; name: string}[] = [{id:'salon',name:'Salón'},{id:'terraza',name:'Terraza'}];
// Reference map: aligned columns, preserving table numbers and configured capacities.
export const floorTables = [
 {id:1,zone:'salon',x:20,y:86},{id:2,zone:'salon',x:20,y:62},{id:3,zone:'salon',x:20,y:38},
 {id:4,zone:'salon',x:50,y:62},{id:5,zone:'salon',x:50,y:38},{id:6,zone:'salon',x:20,y:14},
 {id:7,zone:'salon',x:50,y:14},{id:8,zone:'salon',x:80,y:62},{id:9,zone:'salon',x:80,y:38},{id:10,zone:'salon',x:80,y:14},
 {id:11,zone:'terraza',x:14,y:46},{id:12,zone:'terraza',x:50,y:46},{id:13,zone:'terraza',x:86,y:46},
] as const;
export const hasSofa=(table:number)=>table>=8&&table<=10;
export type TableConfig = {id:number;capacity:number;active:boolean;zone?:Zone;x?:number;y?:number;seating?:'traditional'|'sofa'};
export function tableLayout(t:TableConfig){const legacy=floorTables.find(row=>row.id===t.id);return {...t,zone:t.zone??legacy?.zone??'salon',x:t.x??legacy?.x??50,y:t.y??legacy?.y??50,seating:t.seating??(hasSofa(t.id)?'sofa':'traditional')};}
export type DayHours = {day:number;open:string;close:string;active:boolean};
export type BookingConfig = {enabled:boolean;duration:number;advanceDays:number;hours:DayHours[];tables:TableConfig[];closedDates:string[]};
export type Settings = {version:number;config:BookingConfig};
export const days = ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
export const fixedReservationTimes=Array.from({length:8},(_,i)=>(13+i)*60);
// Keep enabled days and table capacities; existing visits retain their stored end times.
export const hourlyConfig=(config:BookingConfig):BookingConfig=>({...config,tables:config.tables.map(tableLayout),duration:60,hours:config.hours.map(h=>({...h,open:'13:00',close:h.day===0?'17:00':'21:00'}))});
export const bookingDefaults = (): BookingConfig => ({enabled:false,duration:60,advanceDays:60,
 hours:days.map((_,day)=>({day,open:'13:00',close:day===0?'17:00':'21:00',active:false})),tables:floorTables.map(table=>({id:table.id,capacity:0,active:true})),closedDates:[]});
export function localNow(now = new Date()) {
 const parts = new Intl.DateTimeFormat('en-CA',{timeZone:'America/Santiago',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now);
 const part=(type:string)=>parts.find(p=>p.type===type)?.value||'';
 return {date:`${part('year')}-${part('month')}-${part('day')}`,minute:Number(part('hour'))*60+Number(part('minute'))};
}
export function validDate(date:unknown):date is string {return typeof date==='string' && /^\d{4}-\d{2}-\d{2}$/.test(date) && !isNaN(Date.parse(date+'T12:00:00Z')) && new Date(date+'T12:00:00Z').toISOString().slice(0,10)===date;}
export const addDays=(date:string,amount:number)=>new Date(Date.parse(date+'T12:00:00Z')+amount*86400000).toISOString().slice(0,10);
export function minuteOf(time:unknown) {if(typeof time!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))return -1;return Number(time.slice(0,2))*60+Number(time.slice(3));}
export const timeOf=(minute:number)=>`${String(Math.floor(minute/60)).padStart(2,'0')}:${String(minute%60).padStart(2,'0')}`;
export const prettyDate=(date:string)=>new Intl.DateTimeFormat('es-CL',{weekday:'long',day:'numeric',month:'long',timeZone:'America/Santiago'}).format(new Date(date+'T12:00:00Z'));
export function validateConfig(value:unknown):BookingConfig {
 const b=value as BookingConfig;
 if(!b||typeof b.enabled!=='boolean'||b.duration!==60||!Number.isInteger(b.advanceDays)||b.advanceDays<7||b.advanceDays>180||!Array.isArray(b.tables)||b.tables.length>100||!Array.isArray(b.hours)||b.hours.length!==7||!Array.isArray(b.closedDates)||b.closedDates.length>90)throw Error('Revisa las mesas (máximo 100), la anticipación y los días habilitados.');
 const ids=new Set<number>();
 const tables=b.tables.map(input=>{
  if(!input||!Number.isInteger(input.id)||input.id<1||input.id>9999||ids.has(input.id))throw Error('Cada mesa necesita un número único entre 1 y 9999.');
  ids.add(input.id);const row=tableLayout(input);
  if(typeof row.active!=='boolean'||!Number.isInteger(row.capacity)||row.capacity<0||row.capacity>20||(b.enabled&&row.active&&row.capacity<1))throw Error(`Define la capacidad de la mesa ${row.id} o desactívala.`);
  if(!['salon','terraza'].includes(row.zone)||!['traditional','sofa'].includes(row.seating)||!Number.isFinite(row.x)||!Number.isFinite(row.y)||row.x<8||row.x>92||row.y<8||row.y>92)throw Error('Revisa la ubicación y el tipo de asiento de cada mesa.');
  return {id:row.id,capacity:row.capacity,active:row.active,zone:row.zone,x:row.x,y:row.y,seating:row.seating};
 });
 const hours=days.map((_,day)=>{
  const matches=b.hours.filter(row=>row?.day===day),row=matches[0];
  if(matches.length!==1||typeof row.active!=='boolean'||typeof row.open!=='string'||typeof row.close!=='string')throw Error('Revisa los días de atención.');
  return {day,open:'13:00',close:day===0?'17:00':'21:00',active:row.active};
 });
 if(b.closedDates.some(date=>!validDate(date)))throw Error('Hay fechas de cierre no válidas. Usa AAAA-MM-DD.');
 if(b.enabled&&(!tables.some(t=>t.active&&t.capacity>0)||!hours.some(h=>h.active)))throw Error('Configura al menos una mesa y un día de atención antes de activar.');
 return {enabled:b.enabled,duration:b.duration,advanceDays:b.advanceDays,tables,hours,closedDates:[...new Set(b.closedDates)].sort()};
}
export const closingMinute=(date:string)=>new Date(date+'T12:00:00Z').getUTCDay()===0?17*60:21*60;
export function slotsFor(config:BookingConfig,date:string) {
 if(!validDate(date)||config.closedDates.includes(date))return [];
 const day=new Date(date+'T12:00:00Z').getUTCDay(),hours=config.hours.find(row=>row.day===day);
 if(!hours?.active)return [];
 return fixedReservationTimes.filter(minute=>minute<closingMinute(date));
}
export const overlaps=(start:number,end:number,otherStart:number,otherEnd:number)=>start<otherEnd&&end>otherStart;
export type Occupancy = {table_number:number;start_minute:number;end_minute:number};
export const validDuration=(duration:unknown):duration is number=>typeof duration==='number'&&Number.isInteger(duration)&&duration>=60&&duration<=120&&duration%60===0;
export function availableStarts(config:BookingConfig,date:string,duration:number,now=localNow()) {
 return validDuration(duration)?slotsFor(config,date).filter(minute=>minute+duration<=closingMinute(date)&&(date>now.date||(date===now.date&&minute>now.minute))):[];
}
export const requiredCapacity=(party:number,largeGroups=false)=>largeGroups&&party>=5?4:party;
export function availability(config:BookingConfig,date:string,party:number,occupied:Occupancy[],duration=60,largeGroups=false) {
 return availableStarts(config,date,duration).map(minute=>({time:timeOf(minute),minute,tables:config.tables.filter(t=>t.active&&t.capacity>=requiredCapacity(party,largeGroups)&&!occupied.some(r=>r.table_number===t.id&&overlaps(minute,minute+duration,r.start_minute,r.end_minute))).map(t=>t.id)}));
}
export type ReservationRow = {id:string;reference:string;manage_hash:string;service_date:string;table_number:number;start_minute:number;end_minute:number;party_size:number;contact_name:string;guest_name:string;phone:string;email:string;occasion:string;requirements:string;allergies:string;coupon:string;kind:string;status:string;version:number;created_at:number;updated_at:number;actor:string};
export function receipt(row:ReservationRow,tables:TableConfig[]=[]) {return {reference:row.reference,date:row.service_date,table:row.table_number,zone:tables.find(t=>t.id===row.table_number)?.zone??floorTables.find(t=>t.id===row.table_number)?.zone??'salon',time:timeOf(row.start_minute),endTime:timeOf(row.end_minute),party:row.party_size,name:row.guest_name,status:row.status};}
