// Local interval-energy importer and a chronological next-day benchmark.
// All dates use UTC arithmetic on local wall-clock fields. Offsets are validated separately.
const columns='building_id,meter_id,interval_start,minutes,energy_kwh';
const stamp=h=>new Date(h*3600000).toISOString().slice(0,13)+':00:00+07:00';
function importMeters(text){
 const lines=text.replace(/^\uFEFF/,'').trim().split(/\r?\n/);
 if(lines.length>250001)throw Error('Limit the file to 250,000 intervals.');
 const clean=line=>line.split(',').map(c=>c.trim().replace(/^"([^"]*)"$/,'$1').trim());
 if(clean(lines[0]).join(',')!==columns)throw Error('Use the template columns in their original order. Save as comma-separated UTF-8.');
 const map=new Map();
 for(let i=1;i<lines.length;i++){
  if(!lines[i].trim()) continue;
  const fail=s=>{throw Error('Line '+(i+1)+' · '+s)};
  const fields=clean(lines[i]),[b,m,t,step,energy]=fields;
  if(fields.length!==5)fail('Expected five fields.');
  if(![b,m].every(v=>/^[a-zA-Z0-9][a-zA-Z0-9_. -]{0,63}$/.test(v)))fail('Use short alphanumeric IDs starting with a letter or digit.');
  if(!['15','30','60'].includes(step))fail('Use 15, 30 or 60 minutes.');
  if(!/^\d{4}-\d\d-\d\d[T ]\d\d:\d\d(:00)?\+07:00$/.test(t))fail('Use local interval start with +07:00 and zero seconds.');
  const clock=t.replace(' ','T').slice(0,16),ms=Date.parse(clock+':00Z');
  if(!Number.isFinite(ms)||new Date(ms).toISOString().slice(0,16)!==clock||ms%(+step*60000)!==0)fail('Invalid date or misaligned interval.');
  if(!/^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(energy)||!Number.isFinite(+energy)||+energy>1e9)fail('Enter a nonnegative interval total in kWh (maximum 1 billion).');
  const key=b+' / '+m;
  if(!map.has(key))map.set(key,{b,m,step:+step,slots:new Map()});
  const g=map.get(key);
  if(g.step!==+step)fail('Mixed interval lengths for '+key);
  if(g.slots.has(ms))fail('Duplicate timestamp for '+key);
  g.slots.set(ms,+energy);
 }
 if(!map.size)throw Error('The template contains no readings.');
 return map;
}
function hourly(g){
 let start=Infinity,end=-Infinity;
 const sums=new Map();
 for(const [ms,v] of g.slots){
  const h=Math.floor(ms/3600000);start=Math.min(start,h);end=Math.max(end,h);
  const a=sums.get(h)||[0,0];a[0]+=v;a[1]++;sums.set(h,a);
 }
 if(end-start>24*366*10)throw Error('Use at most ten years per meter.');
 const y=Array.from({length:end-start+1},(_,i)=>sums.get(start+i)?.[1]===60/g.step?sums.get(start+i)[0]:null);
 return {start,end,y,valid:y.filter(Number.isFinite).length};
}
const dayName=h=>stamp(h).slice(0,10);
function trainLocal(g){
 const {start,end,y,valid}=hourly(g);
 const first=Math.ceil(start/24)*24-start,N=y.length;
 if(N-first<35*24)throw Error('At least 35 days are required. Found '+valid+' complete hours.');
 if((end+1)%24!==0||y.slice(-24).includes(null)||y.slice(-168,-144).includes(null))throw Error('Complete the last calendar day and the same weekday as the forecast, seven days earlier.');
 const cut=N-14*24,test=N-7*24;
 const rows=[];
 for(let i=first+168;i<N+24;i++){
  const a=y[i-24],b=y[i-168];
  if(a==null||b==null||(i<N&&y[i]==null))continue;
  const date=new Date((start+i)*3600000),h=date.getUTCHours(),weekend=[0,6].includes(date.getUTCDay())?1:0;
  let x=[1,a,b,weekend];
  for(let j=1;j<=3;j++){
   const r=j*h*Math.PI/12;
   x.push(Math.sin(r),Math.cos(r),weekend*Math.sin(r),weekend*Math.cos(r));
  }
  rows.push({i,a,b,x,v:y[i]});
 }
 const train=rows.filter(r=>r.i<cut),val=rows.filter(r=>r.i>=cut&&r.i<test),hold=rows.filter(r=>r.i>=test&&r.i<N),next=rows.filter(r=>r.i>=N);
 if(train.length<(cut-first-168)*.75||val.length<126||hold.length<126||next.length!==24)throw Error('Insufficient paired hours. Each split requires at least 75% coverage with complete 1-day and 7-day lags.');
 if([train,val,hold].some(s=>!s.some(r=>r.v>0)))throw Error('Check the meter. A full split has zero demand.');
 const mean=train.reduce((s,r)=>s+r.v,0)/train.length;
 for(const r of rows){r.x[1]/=mean;r.x[2]/=mean}
 const size=train[0].x.length;
 // Positive ridge penalty on every coefficient except the intercept.
 const A=Array.from({length:size},(_,i)=>Array.from({length:size+1},(_,j)=>i===j&&i?2:0));
 for(const {x,v} of train) for(let i=0;i<size;i++){
  for(let j=0;j<size;j++)A[i][j]+=x[i]*x[j];
  A[i][size]+=x[i]*v;
 }
 for(let i=0;i<size;i++){
  const p=A[i][i];if(!Number.isFinite(p)||Math.abs(p)<1e-10)throw Error('Unstable inputs. Check readings and units.');
  for(let j=i;j<=size;j++)A[i][j]/=p;
  for(let k=0;k<size;k++)if(k!==i){
   const q=A[k][i];for(let j=i;j<=size;j++)A[k][j]-=q*A[i][j];
  }
 }
 for(const r of rows){
  r.ridge=Math.max(0,r.x.reduce((s,u,j)=>s+u*A[j][size],0));
  if(!Number.isFinite(r.ridge))throw Error('Invalid model output. Check the meter.');
 }
 const mae=(s,k)=>s.reduce((n,r)=>n+Math.abs(r[k]-r.v),0)/s.length;
 const names={ridge:'Ridge regression',a:'Previous day',b:'Previous week'};
 const models=Object.keys(names).map(k=>({k,name:names[k],validation:mae(val,k),test:mae(hold,k),wape:100*mae(hold,k)*hold.length/hold.reduce((s,r)=>s+r.v,0)})).sort((a,b)=>a.validation-b.validation);
 const best=models[0],k=best.k;
 const errors=val.map(r=>Math.abs(r.v-r[k])).sort((a,b)=>a-b);
 const delta=errors[Math.ceil(.9*errors.length)-1];
 const forecasts=next.map(r=>[stamp(start+r.i),r[k],Math.max(0,r[k]-delta),r[k]+delta,r.a,r.b]);
 const review=best.wape>=30||best.test>best.validation*1.5;
 const residuals=hold.map(r=>[stamp(start+r.i),r.v,r[k],r.v-r[k],Math.abs(r.v-r[k])>delta]);
 return {valid,total:N,models,best,forecasts,review,residuals,train:train.length,validation:val.length,test:hold.length,day:dayName(end+1),delta,
  covered:hold.filter(r=>Math.abs(r[k]-r.v)<=delta).length,
  cut:dayName(start+cut),testStart:dayName(start+test),end:dayName(end)};
}
if(typeof module!=='undefined'&&module.exports)module.exports={importMeters,hourly,trainLocal,columns,stamp};
