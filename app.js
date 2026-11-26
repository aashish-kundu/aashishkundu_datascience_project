'use strict';
// All forecasts are precomputed by train.py. No internet or runtime ML needed.
const $ = id => document.getElementById(id);
const data = window.CLIMATE_DATA;
const colors = ['#087d75','#d68a27','#5367bf'];
function chart(id, labels, series) {
  const values = series.flatMap(s=>s.values.filter(Number.isFinite));
  let lo=Math.min(...values), hi=Math.max(...values); const pad=Math.max((hi-lo)*.1,.1); lo-=pad; hi+=pad;
  const W=900,H=290,L=65,R=20,T=18,B=45;
  const x=i=>L+i*(W-L-R)/Math.max(1,labels.length-1), y=v=>T+(hi-v)*(H-T-B)/(hi-lo);
  let svg=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Temperature line chart">`;
  for(let i=0;i<=4;i++){const v=lo+(hi-lo)*i/4;svg+=`<line x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}" stroke="#dce5e9"/><text x="${L-8}" y="${y(v)+4}" text-anchor="end" font-size="12" fill="#526b79">${v.toFixed(1)}</text>`;}
  const ticks=[...new Set(Array.from({length:6},(_,i)=>Math.round(i*(labels.length-1)/5)))];
  ticks.forEach(i=>svg+=`<text x="${x(i)}" y="${H-18}" text-anchor="middle" font-size="11" fill="#526b79">${labels[i]}</text>`);
  series.forEach((s,k)=>{let path='',active=false;s.values.forEach((v,i)=>{if(!Number.isFinite(v)){active=false;return;}path+=`${active?'L':'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)} `;active=true;});svg+=`<path d="${path}" stroke="${colors[k]}" stroke-width="2.4" fill="none" ${s.dash?'stroke-dasharray="6 4"':''}/>`;});
  $(id).innerHTML=svg+'</svg><div class="legend">'+series.map((s,k)=>`<span style="--color:${colors[k]}">${s.name}</span>`).join('')+'</div>';
}
function setModels(){const t=data[$('city').value].targets[$('target').value];$('model').replaceChildren(...Object.keys(t.models).map(m=>new Option(m,m)));$('model').value=t.best;render();}
function render(){const d=data[$('city').value], target=$('target').value, t=d.targets[target], m=t.models[$('model').value];const actual=d[target];const labels=d.dates.slice(-24).concat(t.future_dates);
 $('summary').innerHTML=`<div>Latest observed<strong>${actual.at(-1).toFixed(2)} °C</strong>${d.dates.at(-1)}</div><div>Selected model RMSE<strong>${m.rmse.toFixed(3)} °C</strong>24-month holdout</div><div>Best holdout model<strong>${t.best}</strong>Lowest RMSE</div>`;
 chart('history',d.dates,target==='gap'?[{name:'Urban − reference',values:d.gap}]:[{name:'Urban',values:d.urban},{name:'Reference',values:d.reference}]);
 $('period').textContent=`Holdout: ${d.dates.at(-24)} to ${d.dates.at(-1)} | Forecast: ${t.future_dates[0]} to ${t.future_dates.at(-1)}. Forecast dates may now be in the past; they remain unverified predictions.`;
 chart('forecast',labels,[{name:'Observed holdout',values:actual.slice(-24)},{name:'Holdout prediction',values:m.test,dash:true},{name:'Future forecast',values:Array(24).fill(null).concat(m.future),dash:true}]);
 $('metrics').replaceChildren(...Object.entries(t.models).sort((a,b)=>a[1].rmse-b[1].rmse).map(([name,r])=>{let row=document.createElement('tr');if(name===t.best)row.className='best';[name+(name===t.best?' (best)':''),r.rmse.toFixed(3),r.mae.toFixed(3)].forEach(v=>{const c=row.insertCell();c.textContent=v;});return row;}));
 chart('archive',d.archive.dates,[{name:'Annual average',values:d.archive.values}]);
}
$('city').replaceChildren(...Object.keys(data).map(c=>new Option(c,c)));$('city').value='Delhi';$('city').onchange=setModels;$('target').onchange=setModels;$('model').onchange=render;
$('download').onclick=()=>{const city=$('city').value,target=$('target').value,model=$('model').value,t=data[city].targets[target];const csv='city,target,model,date,prediction_c\n'+t.future_dates.map((d,i)=>[city,target,model,d,t.models[model].future[i]].join(',')).join('\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));const a=document.createElement('a');a.href=url;a.download=`${city}-${target}-forecast.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};setModels();
