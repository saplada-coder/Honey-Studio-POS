type RentalGroupRow={id:string;loyaltyGroup?:string;cust:string;phone?:string;userId?:string;start:string;end:string;status:string};
export function groupRentalCards<T extends RentalGroupRow>(rows:T[]){
  const groups=new Map<string,T[]>();
  for(const row of rows){
    const key=JSON.stringify([row.loyaltyGroup||row.id,row.userId||row.phone||row.cust,row.start,row.end,row.status]);
    groups.set(key,[...(groups.get(key)||[]),row]);
  }
  return [...groups.values()].map(members=>{
    const primary=members.find(r=>r.id===r.loyaltyGroup)||members[0];
    return {...primary,groupMembers:members,extraItems:members.filter(r=>r.id!==primary.id)};
  });
}
