export const DEFAULT_MIN_STOCK=5;
export function normalizeMinStock(value:unknown):number|null{
 if(typeof value!=='number'||!Number.isFinite(value)||value<0||value>1_000_000_000)return null;
 return Math.round(value*1000)/1000;
}
export function getStockLevel(quantity:number,minStock=DEFAULT_MIN_STOCK){
 if(quantity<=0)return 'empty';
 if(quantity<=minStock)return 'low';
 return 'enough';
}
