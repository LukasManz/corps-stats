const seasons=["2026", "2025", "2024", "2023", "2022", "2019", "2018", "2017", "2016", "2015", "2014", "2013", "2012", "2011", "2010", "2009", "2008", "2007", "2006", "2005", "2004", "2003", "2002", "2001", "2000", "1999", "1998", "1997", "1996", "1995", "1994", "1993", "1992", "1991", "1990", "1989", "1988", "1987", "1986", "1985", "1984", "1983", "1982", "1981", "1980", "1979", "1978", "1977", "1976", "1975", "1974", "1973", "1972"];
const apiBase='https://corpsstats-api.belovedlobster16.chatgpt.site/v1/';
const apiRequests=new Map();
function requestData(path){
 if(!apiRequests.has(path)){
  const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),4500);
  const result=fetch(apiBase+path,{signal:ctrl.signal,credentials:'omit',referrerPolicy:'no-referrer'})
   .then(r=>{if(!r.ok)throw Error('API '+r.status);return r.json()})
   .catch(e=>{apiRequests.delete(path);throw e}).finally(()=>clearTimeout(timer));
  apiRequests.set(path,result)
 }
 return apiRequests.get(path)
}
function archiveNotice(fallback){
 const node=document.getElementById('dataStatus');
 node.textContent=fallback?'Showing saved archive data':'CorpsStats API';
}
async function catalog(){
 try{
  const {seasons:years}=await requestData('seasons');
  if(!years.length||!years.every(y=>/^\d{4}$/.test(y)))throw Error();
  seasons.splice(0,seasons.length,...years.map(String).sort().reverse());
  return true
 }catch{return false}
}
async function getShow(y,id){
 const e=await requestData(id?'shows/'+y+'/'+encodeURIComponent(id):'finals/'+y);
 if(!e.results?.length||!e.date.startsWith(y)|| (id?e.id!==id:e.name!=='Finals')||!e.results.every(r=>Number.isFinite(r.score)))throw Error('Invalid results');
 return e
}
function profileLink(name,year){
 const url='corps.html?name='+encodeURIComponent(name)+'&year='+year;
 const a=document.createElement('a');
 a.href=url;a.textContent=name;a.className='profileLink';
 return a.outerHTML
}
