const cfg=window.YESMR_CONFIG||{};
const ready=cfg.SUPABASE_URL?.startsWith('https://')&&cfg.SUPABASE_ANON_KEY&&!cfg.SUPABASE_ANON_KEY.includes('YOUR_');
const db=ready?supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY):null;
const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let catalogue=[], cities=[];
const wa=(num,msg)=>`https://wa.me/${num}?text=${encodeURIComponent(msg)}`;
async function loadCatalogue(){
 if(!db)return;
 const [{data:s},{data:c}]=await Promise.all([db.from('services').select('*').eq('active',true).order('sort_order'),db.from('service_cities').select('name').eq('active',true).order('name')]);
 catalogue=s||[]; cities=(c||[]).map(x=>x.name);
 const groups={'Massage Therapy':'massage-cards','Body Scrub & Polishing':'bodycare-cards','Fitness & Nutrition':'wellness-cards','Combo Packages':'combo-cards'};
 for(const [cat,id] of Object.entries(groups)){
  const el=$('#'+id); if(!el)continue;
  const items=catalogue.filter(x=>x.category===cat);
  el.innerHTML=items.map((x,i)=>{const prices=x.duration_prices||{};const priceHtml=x.pricing_mode==='enquiry'?'<p class="enquiry">Contact us for consultation</p>':`<div class="prices">${Object.entries(prices).map(([d,p])=>`<span>${d} min <b>₹${Number(p).toLocaleString('en-IN')}</b></span>`).join('')}</div>`;
  return `<article class="service"><span class="num">${String(i+1).padStart(2,'0')}</span><h3>${esc(x.name)}</h3><p>${esc(x.description)}</p>${priceHtml}<button class="text-btn" data-catalogue-service="${x.id}">${x.pricing_mode==='enquiry'?'Enquire on WhatsApp ↗':'Choose session ↗'}</button></article>`}).join('')||'<p class="muted">Services will be listed here.</p>';
 }
 const city=$('select[name="city"]');if(city)city.innerHTML='<option value="">Choose city</option>'+cities.map(x=>`<option>${esc(x)}</option>`).join('');
 const service=$('#service');if(service){service.innerHTML='<option value="">Choose service</option>'+catalogue.filter(x=>x.pricing_mode==='fixed').map(x=>`<option value="${esc(x.name)}">${esc(x.name)}</option>`).join('');service.addEventListener('change',updateDurationOptions);}
 document.querySelectorAll('[data-catalogue-service]').forEach(btn=>btn.onclick=()=>{const item=catalogue.find(x=>x.id===btn.dataset.catalogueService);if(!item)return;if(item.pricing_mode==='enquiry'){window.open(wa(cfg.WHATSAPP_NUMBER||'917747837757',`Hello YESMR, I would like to enquire about ${item.name}. Please share details.`),'_blank');return;}$('#service').value=item.name;updateDurationOptions();updateSummary();location.hash='book';});
 updateDurationOptions();
}
function updateDurationOptions(){const service=$('#service'),duration=$('#duration');if(!service||!duration)return;const item=catalogue.find(x=>x.name===service.value);const previous=duration.value;const prices=item?.duration_prices||{};duration.innerHTML='<option value="">Choose duration</option>'+Object.keys(prices).sort((a,b)=>Number(a)-Number(b)).map(d=>`<option value="${d}">${d} minutes — ₹${Number(prices[d]).toLocaleString('en-IN')}</option>`).join('');if(prices[previous])duration.value=previous;updateSummary();}
function updateSummary(){
 const form=$('#booking-form');if(!form)return;
 const f=new FormData(form),item=catalogue.find(x=>x.name===f.get('service')),duration=f.get('duration'),distance=f.get('distance_range'),pref=f.get('therapist_preference');
 if(!item||!duration||item.pricing_mode!=='fixed'){if($('#price-summary'))$('#price-summary').textContent='Select a service and duration to calculate your estimate.';return;}
 const base=Number((item.duration_prices||{})[duration]);if(!base){$('#price-summary').textContent='This duration is not available for the selected service.';return;}
 const specific=pref==='specific'?200:0,conv=distance==='over_15'?250:0,advance=distance==='over_15'?500:300,credit=distance==='over_15'?250:300,total=base+specific+50+conv;
 $('#price-summary').innerHTML=`<b>Estimated payment summary</b><br>${esc(item.name)}: ₹${base.toLocaleString('en-IN')}<br>Specific therapist: ₹${specific}<br>Platform fee: ₹50<br>${conv?'Distance convenience fee: ₹250<br>':''}<b>Estimated total: ₹${total.toLocaleString('en-IN')}</b><br>Advance: ₹${advance} (${credit} credited)<br>Balance after advance: ₹${(total-credit).toLocaleString('en-IN')}`;
}
function escText(s){return esc(s)}
async function loadTherapists(){if(!db)return;const {data,error}=await db.from('therapists').select('id,display_name,age,experience,specialities,regions,service_type,photo_url').eq('active',true).order('display_name');if(error)return;$('#therapist-list').innerHTML=(data||[]).map(t=>`<article class="therapist">${t.photo_url?`<img src="${esc(t.photo_url)}" alt="Therapist profile">`:''}<h3>${esc(t.display_name)}</h3><p>${esc(t.experience||'')}</p><p>${esc(t.specialities||'')}</p><small>${esc(t.regions||'')} · ${esc(t.service_type||'')}</small></article>`).join('')||'<p class="muted">No therapist profiles are currently published.</p>';$('#therapist-choice').innerHTML='<option value="">Choose a therapist</option>'+(data||[]).map(t=>`<option value="${t.id}">${esc(t.display_name)} — ${esc(t.regions||'')}</option>`).join('');}
const booking=$('#booking-form');
if(booking){
 booking.addEventListener('input',updateSummary);booking.addEventListener('change',updateSummary);
 booking.addEventListener('submit',async e=>{e.preventDefault();if(!db){$('#booking-result').textContent='Owner setup required: configure Supabase first.';return;}
 const f=Object.fromEntries(new FormData(booking)),item=catalogue.find(x=>x.name===f.service),base=Number(item?.duration_prices?.[f.duration]);
 if(!item||item.pricing_mode!=='fixed'||!base){$('#booking-result').textContent='Please choose a valid priced service and duration.';return;}
 const specific=f.therapist_preference==='specific'?200:0,conv=f.distance_range==='over_15'?250:0,advance=f.distance_range==='over_15'?500:300;
 const row={customer_name:f.customer_name,phone:f.phone,city:f.city,service_type:f.service_type,service:f.service,duration_minutes:Number(f.duration),therapist_preference:f.therapist_preference,therapist_id:f.therapist_preference==='specific'?f.therapist_id:null,distance_range:f.distance_range,preferred_date:f.preferred_date,preferred_time:f.preferred_time,full_address:f.full_address,landmark:f.landmark,service_price:base,specific_therapist_fee:specific,platform_fee:50,convenience_fee:conv,estimated_total:base+specific+50+conv,advance_due:advance,advance_credit:f.distance_range==='over_15'?250:300,status:'Pending'};
 const {error}=await db.from('bookings').insert(row);if(error){$('#booking-result').textContent='Could not submit booking: '+error.message;return;}
 const msg=`YESMR booking request\nName: ${f.customer_name}\nPhone: ${f.phone}\nCity: ${f.city}\nService: ${f.service} (${f.duration} min)\nTotal: ₹${row.estimated_total}\nAdvance: ₹${advance}`;
 $('#booking-result').innerHTML='Your booking request has been recorded as Pending. Our team will review it.';window.open(wa(cfg.WHATSAPP_NUMBER||'917747837757',msg),'_blank');booking.reset();updateSummary();
 });
}
const appForm=$('#application-form');
if(appForm)appForm.addEventListener('submit',async e=>{e.preventDefault();if(!db){$('#application-result').textContent='Owner setup required: configure Supabase first.';return;}const fd=new FormData(appForm),age=Number(fd.get('age'));if(age<18||!fd.get('male_adult')){ $('#application-result').textContent='Applicants must be male and at least 18 years old.';return;}
 const file=fd.get('photo');let photo_path=null;if(file&&file.size){if(file.size>5*1024*1024){$('#application-result').textContent='Photo must be under 5 MB.';return;}photo_path=`applications/${crypto.randomUUID()}.${(file.name.split('.').pop()||'jpg').toLowerCase()}`;const {error}=await db.storage.from('application-photos').upload(photo_path,file,{contentType:file.type});if(error){$('#application-result').textContent=error.message;return;}}
 const row={full_name:fd.get('full_name'),phone:fd.get('phone'),age,city:fd.get('city'),state:fd.get('state'),experience_level:fd.get('experience_level'),service_regions:fd.get('service_regions'),specialities:fd.get('specialities'),languages:fd.get('languages'),service_type:fd.get('service_type'),availability:fd.get('availability'),intro:fd.get('intro'),photo_path,status:'Pending'};
 const {error}=await db.from('masseur_applications').insert(row);if(error){$('#application-result').textContent=error.message;return;}
 $('#application-result').textContent='Application saved in YESMR admin dashboard. Opening WhatsApp…';
 const msg=`New YESMR Masseur Application\nName: ${row.full_name}\nAge: ${age}\nPhone: ${row.phone}\nCity/State: ${row.city}, ${row.state}\nExperience: ${row.experience_level}\nSpecialities: ${row.specialities}`;
 window.open(wa(cfg.WHATSAPP_NUMBER||'917747837757',msg),'_blank');appForm.reset();
});
if(db){loadCatalogue();loadTherapists();}else{if($('#booking-result'))$('#booking-result').textContent='Bookings are enabled after Supabase configuration.';}
if(booking)updateSummary();
