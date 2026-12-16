import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { BrowserRouter, Routes, Route, useNavigate, useLocation, Navigate } from "react-router-dom";
import { AreaChart, Area, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Legend } from "recharts";
import { Truck, Users, Fuel, Wrench, Settings, FileText, Home, ChevronLeft, ChevronRight, ChevronDown, Plus, Search, Zap, Clock, Gauge, DollarSign, AlertTriangle, X, Save, LogOut, Eye, EyeOff, Shield, Download, BarChart3, ClipboardList, Trash2, Pencil, Lock, FileCheck, Bell, Check, CheckCircle, Briefcase, Camera, Droplet, Flame, Trophy, TrendingUp, TrendingDown, Package, Send, ShoppingCart, Calendar, Filter, FileDown, MapPin, Paperclip, Upload, Wallet } from "lucide-react";
import { supabase } from "./supabase.js";
import { db, signIn, signOut, getSession, getProfile, inviteUser, resetPassword } from "./db.js";
import LiveMapPage from "./LiveMapPage.jsx";

const isMob=()=>typeof window!=="undefined"&&window.innerWidth<768;
const P="#0F62FE";
// Roles that can look but not change anything (Viewer and the imprest approvers Audit /
// HQ Accounts / Senior Manager). Their write buttons are hidden; the database refuses
// their writes anyway (20261005_access_rules.sql).
const isReadOnlyRole=u=>!["Super Admin","Fleet Manager","Store Staff"].includes(u?.role);
// DB field mappers
const toV=(r)=>({id:r.id,name:r.name,type:r.type,year:r.year,status:r.status,km:Number(r.km)||0,driver:r.driver,loc:r.loc,nextSvc:r.next_svc,plate:r.plate,img:r.img,vin:r.vin,group:r.grp,fuelType:r.fuel_type,svcCostLife:Number(r.svc_cost_life)||0,fuelCostLife:Number(r.fuel_cost_life)||0,otherCostLife:Number(r.other_cost_life)||0});
const fromV=(v)=>({id:v.id,name:v.name,type:v.type,year:v.year||0,status:v.status,km:v.km||0,driver:v.driver||"",loc:v.loc||"",next_svc:v.nextSvc||"",plate:v.plate||"",img:v.img||"🚛",vin:v.vin||"",grp:v.group||"",fuel_type:v.fuelType||"",svc_cost_life:v.svcCostLife||0,fuel_cost_life:v.fuelCostLife||0,other_cost_life:v.otherCostLife||0});
const toG=(r)=>({id:r.id,name:r.name,brand:r.brand,cap:r.cap,status:r.status,hrs:Number(r.hrs)||0,loc:r.loc,nextSvc:r.next_svc,costHr:Number(r.cost_hr)||0,tank:r.tank,assigned:r.assigned,fuelType:r.fuel_type,svcCostLife:Number(r.svc_cost_life)||0,fuelCostLife:Number(r.fuel_cost_life)||0,assetType:r.asset_type||"generator",meterUnit:r.meter_unit});
const fromG=(g)=>({id:g.id,name:g.name,brand:g.brand||"",cap:g.cap||"",status:g.status,hrs:g.hrs||0,loc:g.loc||"",next_svc:g.nextSvc||"",cost_hr:g.costHr||0,tank:g.tank||0,assigned:g.assigned||"",fuel_type:g.fuelType||"",svc_cost_life:g.svcCostLife||0,fuel_cost_life:g.fuelCostLife||0,asset_type:g.assetType||"generator",...(g.meterUnit!=null?{meter_unit:g.meterUnit}:{})});
const toFL=(r)=>({id:r.id,asset:r.asset,date:r.date,litres:Number(r.litres)||0,cost:Number(r.cost)||0,reading:Number(r.reading)||0,station:r.station,isGen:r.is_gen,fuelType:r.fuel_type,receiptPath:r.receipt_path||""});
const fromFL=(f)=>({asset:f.asset,date:f.date,litres:f.litres||0,cost:f.cost||0,reading:f.reading||0,station:f.station||"",is_gen:f.isGen||false,fuel_type:f.fuelType||"Diesel",...(f.receiptPath!==undefined?{receipt_path:f.receiptPath||""}:{})});
const toWO=(r)=>({id:r.id,asset:r.asset,type:r.type,priority:r.priority,status:r.status,desc:r.descr,assignee:r.assignee,due:r.due,cost:Number(r.cost)||0,isGen:r.is_gen,invoicePath:r.invoice_path||""});
const fromWO=(w)=>({id:w.id,asset:w.asset,type:w.type,priority:w.priority,status:w.status||"Open",descr:w.desc||"",assignee:w.assignee||"",due:w.due||"",cost:w.cost||0,is_gen:w.isGen||false,...(w.invoicePath!==undefined?{invoice_path:w.invoicePath||""}:{})});
const toP=(r)=>({id:r.id,vehicle:r.vehicle,docType:r.doc_type,issueDate:r.issue_date,expiryDate:r.expiry_date,status:r.status,note:r.note,docPath:r.doc_path||""});
const fromP=(p)=>({vehicle:p.vehicle,doc_type:p.docType,issue_date:p.issueDate||"",expiry_date:p.expiryDate||"",status:p.status||"Valid",note:p.note||"",...(p.docPath!==undefined?{doc_path:p.docPath||""}:{})});
const toSR=(r)=>({id:r.id,vehicle:r.vehicle,type:r.type,intervalKm:r.interval_km,intervalDays:r.interval_days,lastDoneKm:r.last_done_km,lastDoneDate:r.last_done_date,nextDueKm:r.next_due_km,nextDueDate:r.next_due_date,status:r.status});
const fromSR=(s)=>({vehicle:s.vehicle,type:s.type,interval_km:s.intervalKm||0,interval_days:s.intervalDays||0,last_done_km:s.lastDoneKm||0,last_done_date:s.lastDoneDate||"",next_due_km:s.nextDueKm||0,next_due_date:s.nextDueDate||"",status:s.status||"Upcoming"});
const toOdo=(r)=>({id:r.id,asset:r.asset,reading:Number(r.reading)||0,date:r.date,type:r.type});
// Diesel module mappers
const toDR=(r)=>({id:r.id,generatorId:r.generator_id,storeLoc:r.store_location,date:r.date,genHoursOpening:Number(r.gen_hours_opening)||null,genHoursClosing:Number(r.gen_hours_closing)||null,hoursRun:Number(r.hours_run)||0,dieselLevelActual:Number(r.diesel_level_actual)||null,dieselLevelTheoretical:Number(r.diesel_level_theoretical)||null,dieselAdded:Number(r.diesel_added)||0,consumptionLitres:Number(r.consumption_litres)||null,consumptionRate:Number(r.consumption_rate)||null,genPhotoUrl:r.gen_photo_url,genSource:r.gen_photo_reading_source||"manual",dieselLevelPhotoUrl:r.diesel_level_photo_url||"",aiReadings:r.ai_readings_json,aiConfidence:r.ai_confidence,nepaHours:Number(r.nepa_hours)||0,nepaMeterOpening:Number(r.nepa_meter_opening)||null,nepaMeterClosing:Number(r.nepa_meter_closing)||null,nepaPhotoUrl:r.nepa_photo_url,nepaSource:r.nepa_source||"manual",discrepancyLitres:r.discrepancy_litres!=null?Number(r.discrepancy_litres):null,discrepancyFlag:r.discrepancy_flag,batchesProduced:r.batches_produced!=null?Number(r.batches_produced):null,pansFired:r.pans_fired!=null?Number(r.pans_fired):null,submittedBy:r.submitted_by,notes:r.notes,createdAt:r.created_at});
const fromDR=(d)=>({generator_id:d.generatorId,store_location:d.storeLoc,date:d.date,gen_hours_opening:d.genHoursOpening,gen_hours_closing:d.genHoursClosing,diesel_level_actual:d.dieselLevelActual,diesel_level_theoretical:d.dieselLevelTheoretical,diesel_added:d.dieselAdded||0,consumption_litres:d.consumptionLitres,consumption_rate:d.consumptionRate,gen_photo_url:d.genPhotoUrl||"",gen_photo_reading_source:d.genSource||"manual",diesel_level_photo_url:d.dieselLevelPhotoUrl||"",ai_readings_json:d.aiReadings||null,ai_confidence:d.aiConfidence||null,nepa_hours:d.nepaHours||0,nepa_meter_opening:d.nepaMeterOpening,nepa_meter_closing:d.nepaMeterClosing,nepa_photo_url:d.nepaPhotoUrl||"",nepa_source:d.nepaSource||"manual",discrepancy_litres:d.discrepancyLitres,discrepancy_flag:d.discrepancyFlag||false,batches_produced:d.batchesProduced??null,...(d.pansFired!==undefined?{pans_fired:d.pansFired}:{}),submitted_by:d.submittedBy,notes:d.notes||""});
const toDT=(r)=>({id:r.id,date:r.date,storeLoc:r.store_location,sourceGenId:r.source_generator_id,destType:r.dest_type||"vehicle",destId:r.dest_id,destLabel:r.dest_label||"",litres:Number(r.litres)||0,notes:r.notes||"",recordedBy:r.recorded_by,createdAt:r.created_at,destStore:r.dest_store||null,confirmed:!!r.received_confirmed,receivedDate:r.received_date||null,receivedBy:r.received_by||null});
const fromDT=(d)=>({date:d.date,store_location:d.storeLoc,source_generator_id:d.sourceGenId||null,dest_type:d.destType||"vehicle",dest_id:d.destId||null,dest_label:d.destLabel||"",litres:d.litres,notes:d.notes||"",recorded_by:d.recordedBy||null,...(d.destStore!==undefined?{dest_store:d.destStore}:{})});
const toNPL=(r)=>({id:r.id,storeLoc:r.store_location,fromDate:r.from_date,toDate:r.to_date,totalHours:Number(r.total_hours)||0,meterOpening:r.meter_opening!=null?Number(r.meter_opening):null,meterClosing:r.meter_closing!=null?Number(r.meter_closing):null,photoUrl:r.photo_url||"",notes:r.notes||"",submittedBy:r.submitted_by,createdAt:r.created_at});
const toSC=(r)=>({id:r.id,tank:r.tank,date:r.date,litres:Number(r.litres)||0,photoUrl:r.photo_url||"",notes:r.notes||"",recordedBy:r.recorded_by,createdAt:r.created_at});
const toTL=(r)=>({id:r.id,date:r.date,kind:r.kind||"load",litres:Number(r.litres)||0,notes:r.notes||"",recordedBy:r.recorded_by,createdAt:r.created_at});
const toLOSS=(r)=>({id:r.id,purchaseId:r.purchase_id,date:r.date,location:r.location||"main",litres:Number(r.litres)||0,reason:r.reason||"",recordedBy:r.recorded_by,createdAt:r.created_at});
const toGAS=(r)=>({id:r.id,storeLoc:r.store_location,purchaseDate:r.purchase_date,kg:Number(r.kg)||0,cost:r.cost!=null?Number(r.cost):null,fixedDate:r.fixed_date||null,finishedDate:r.finished_date||null,notes:r.notes||"",recordedBy:r.recorded_by,createdAt:r.created_at,
  purchaseId:r.purchase_id||null,received:r.received_confirmed!==false,receivedDate:r.received_date||null,receivedBy:r.received_by||null});   // received: false only for gas sent but not yet accepted
const toGSC=(r)=>({id:r.id,date:r.date,kgEach:Number(r.kg_each)||0,cylinders:Number(r.cylinders)||0,notes:r.notes||"",createdAt:r.created_at});
const toGP=(r)=>({id:r.id,date:r.date,supplier:r.supplier||"",cylinders:Number(r.cylinders)||0,kgEach:Number(r.kg_each)||0,cost:r.cost!=null?Number(r.cost):null,notes:r.notes||"",createdAt:r.created_at});
const toMC=(r)=>({id:r.id,generatorId:r.generator_id,date:r.date,oldReading:r.old_reading!=null?Number(r.old_reading):null,newReading:Number(r.new_reading)||0,reason:r.reason||"",recordedBy:r.recorded_by,createdAt:r.created_at});
const toNS=(r)=>({id:r.id,storeLoc:r.store_location,date:r.date,hours:Number(r.hours),notes:r.notes||"",recordedBy:r.recorded_by,createdAt:r.created_at});
const toPW=(r)=>({id:r.id,storeLoc:r.store_location,onAt:r.on_at,offAt:r.off_at||null,notes:r.notes||"",recordedBy:r.recorded_by,createdAt:r.created_at});
const fromNPL=(d)=>({store_location:d.storeLoc,from_date:d.fromDate,to_date:d.toDate,total_hours:d.totalHours||null,meter_opening:d.meterOpening,meter_closing:d.meterClosing,photo_url:d.photoUrl||"",notes:d.notes||"",submitted_by:d.submittedBy||null});
const toLOCK=(r)=>({id:r.id,storeLoc:r.store_location||null,fromDate:r.from_date,toDate:r.to_date,reason:r.reason||"",lockedBy:r.locked_by,createdAt:r.created_at});
const toDP=(r)=>({id:r.id,date:r.date,supplier:r.supplier,litres:Number(r.litres)||0,litresReceived:r.litres_received!=null?Number(r.litres_received):null,pricePerL:Number(r.price_per_litre)||0,totalCost:Number(r.total_cost)||0,notes:r.notes,purchasedBy:r.purchased_by,createdAt:r.created_at,destination:r.destination||"main"});
const fromDP=(p)=>({date:p.date,supplier:p.supplier,litres:p.litres,litres_received:p.litresReceived??null,price_per_litre:p.pricePerL,notes:p.notes||"",purchased_by:p.purchasedBy,...(p.destination!==undefined?{destination:p.destination}:{})});
const toDD=(r)=>({id:r.id,purchaseId:r.purchase_id,date:r.date,storeLoc:r.store_location,litres:Number(r.litres)||0,confirmed:r.received_confirmed,receivedDate:r.received_date,receivedBy:r.received_by,notes:r.notes,distributedBy:r.distributed_by,createdAt:r.created_at,source:r.source||null});
const fromDD2=(d)=>({purchase_id:d.purchaseId||null,date:d.date,store_location:d.storeLoc,litres:d.litres,received_confirmed:d.confirmed||false,notes:d.notes||"",distributed_by:d.distributedBy,...(d.source!==undefined?{source:d.source}:{})});
// After a delivery is ACCEPTED, fold its litres into that day's already-saved
// reading (if one exists). diesel_added is computed at reading-save time, so a
// delivery recorded/accepted AFTER the reading was saved never reaches it —
// the tank jump then reads as a huge positive "discrepancy" and flags (e.g.
// Okitipupa CR Jun 13: reading saved day 1, 3,000 L delivery accepted day 3).
// Delta math: expected level rises by the accepted litres, so discrepancy
// falls by the same amount; re-evaluate the flag against the stored expected
// burn (same 20% + 25 L min-burn rule as handleSave).
// Diesel moved from ANOTHER STORE (dest_type 'store', 2026-10-10): the
// receiving store accepts it like an admin delivery, and only then does it
// count there -- added to that day's reading (same back-fill as a delivery).
// The sending store's tank went down when it was sent (a transfer out).
const isIncoming=(t,store)=>t.destType==="store"&&!!store&&t.destStore===store;
// ONE TANK PER STORE FOR ITS GENERATORS (2026-10-29). All the generators at a
// store draw from the same tank -- Ikare CR switches between its two, and
// Akure 1 has run two since 12 Oct with staff typing the same level on both --
// so tank figures (used, levels, the stock sheet, Diesel in Tank, gaps) follow
// the TANK. Measured per generator, a switch measured the returning generator
// from its own reading weeks earlier (Ikare CR 17 Aug: 1,778 L "used" for about
// 143 L) and a store logging both generators counted every litre twice. An oven
// keeps its own tank (filled from the generator's by a transfer). A transfer
// saved without a source came out of the store's generator tank (at an
// oven-only store, its oven). tankKeyFn(generators)(assetId, store) -> key.
const tankKeyFn=(generators)=>{const m=new Map((generators||[]).map(g=>[g.id,g]));
  return(genId,store)=>{const g=genId?m.get(genId):null;
    if(g)return g.assetType==="oven"?g.id:"gens:"+(store||g.loc||"");
    if(genId)return genId;   // an asset no longer on file keeps its own tank
    const at=(generators||[]).filter(x=>x.loc===store);
    return(at.length===1&&at[0].assetType==="oven")?at[0].id:"gens:"+(store||"");};};
// The tanks a store actually uses: assets with a reading in the last 30 days
// (Okitipupa CR keeps an idle second generator on file), and only ONE generator
// per store -- they share the tank. Generators first. Where two or more tanks
// are in use (Ondo / Owo / Oye Bakery: generator + oven), the receiving store
// says which tank a transfer went into on Accept.
const activeTanks=(store,generators,readings)=>{const all=(generators||[]).filter(g=>g.loc===store);const cut=ngDate(Date.now()-30*864e5);
  const used=new Set((readings||[]).filter(r=>r.storeLoc===store&&r.date>=cut).map(r=>r.generatorId));const act=all.filter(g=>used.has(g.id));
  const list=(act.length?act:all).slice().sort((a,b)=>(a.assetType==="oven")-(b.assetType==="oven"));
  return list.filter((g,i)=>g.assetType==="oven"||list.findIndex(x=>x.assetType!=="oven")===i);};
// Two or more of a store's generators IN USE on its one tank (a reading in the
// last 30 days, or on the day being logged): Akure 1, Ikare CR and Oye Bakery in
// Dec 2026. The Diesel Log takes them TOGETHER -- the tank level once and an
// hour meter per generator -- because typing the level on each generator's
// reading let the two disagree (Akure 1, 5 Dec 2026: 500 L on one, 250 L on the
// other). Not for a 10-hour-step (Kh) meter, which is checked by month.
const sharedTankGens=(store,generators,readings,date)=>{
  const gens=(generators||[]).filter(g=>g.loc===store&&g.assetType!=="oven");if(gens.length<2)return[];
  const cut=ngDate(Date.now()-30*864e5);
  const use=new Set((readings||[]).filter(r=>r.storeLoc===store&&(r.date>=cut||r.date===date)).map(r=>r.generatorId));
  const list=gens.filter(g=>use.has(g.id)).sort((a,b)=>String(a.name).localeCompare(String(b.name)));
  return(list.length>=2&&!list.some(isKhGen))?list:[];};
const defaultTankOf=(store,generators)=>((generators||[]).find(g=>g.loc===store&&g.assetType!=="oven")||(generators||[]).find(g=>g.loc===store)||{}).id||null;
// the tank an incoming store transfer is counted on: the one the receiver chose, else the store's main tank
const transferTankOf=(t,generators)=>(t.destId&&(generators||[]).some(g=>g.id===t.destId&&g.loc===t.destStore))?t.destId:defaultTankOf(t.destStore,generators);
async function acceptStoreTransfer(t,user,setDieselTransfers,dieselReadings,setDieselReadings,generators,tank){
  const body={received_confirmed:true,received_date:ngDate(Date.now()),received_by:user?.uid||null};
  if(tank&&tank!==t.destId)body.dest_id=tank;   // the database only allows this together with accepting
  const row=await db.updateDieselTransfer(t.id,body);
  if(setDieselTransfers)setDieselTransfers(prev=>prev.map(x=>x.id===t.id?toDT(row):x));
  await applyAcceptToReading({storeLoc:t.destStore,date:t.date,litres:t.litres},dieselReadings,setDieselReadings,generators,tank||transferTankOf(t,generators));
}
// Accept for a store transfer. With one tank in use it accepts at once; with
// two or more it first asks which tank the diesel went into (generator first).
function AcceptTransferButton({t,tanks,onAccept,small}){
  const [open,setOpen]=useState(false);const [busy,setBusy]=useState(false);
  const go=async(tank)=>{setBusy(true);try{await onAccept(t,tank);}finally{setBusy(false);setOpen(false);}};
  const b={padding:small?"3px 10px":"6px 14px",borderRadius:7,border:"1.5px solid #24A148",background:"#24A148",color:"#fff",fontSize:small?10:11,fontWeight:700,cursor:"pointer",whiteSpace:"nowrap"};
  if((tanks||[]).length<2)return <button type="button" disabled={busy} onClick={()=>go(null)} style={b}>{busy?"Saving...":"Accept"}</button>;
  if(!open)return <button type="button" onClick={()=>setOpen(true)} style={b}>Accept</button>;
  return(<div style={{display:"flex",flexDirection:"column",gap:4,alignItems:"flex-end"}}>
    <span style={{fontSize:10,fontWeight:700,color:"#525252"}}>Which tank did it go into?</span>
    <div style={{display:"flex",gap:4,flexWrap:"wrap",justifyContent:"flex-end"}}>{tanks.map((g,i)=>(<button key={g.id} type="button" disabled={busy} onClick={()=>go(g.id)} style={{...b,background:i===0?"#24A148":"#fff",color:i===0?"#fff":"#24A148"}}>{g.name}</button>))}
      <button type="button" onClick={()=>setOpen(false)} style={{...b,background:"#fff",color:"#8D8D8D",border:"1.5px solid #E0E0E0"}}>Cancel</button></div>
  </div>);
}
// A store's saved reading counts the deliveries it ACCEPTED (diesel_added). When
// that changes -- the store accepts one after saving, or a manager later corrects
// or deletes an accepted delivery -- shift that day's reading by the difference
// (2026-10-07). Before this, only accepting did: Akure 6's 30 Sep delivery was
// corrected 1,000 -> 580 L but its reading still said 1,000 L received.
// Generators: the stored gap moves the other way and the flag is re-judged with
// handleSave's rule (over 20% of the expected burn AND at least 25 L). Ovens:
// what was used = tank drop + added, so it moves with it (L/batch too).
async function shiftReadingAdded({storeLoc,date,delta,targetGenId},dieselReadings,setDieselReadings,generators){
  if(!delta)return null;
  try{
    const rs=(dieselReadings||[]).filter(r=>r.storeLoc===storeLoc&&r.date===date);
    if(!rs.length)return null;
    const isOven=r=>((generators||[]).find(g=>g.id===r.generatorId)?.assetType)==="oven";
    // a store transfer goes on the reading of the tank it went into -- for the generator tank, any of the
    // store's generators (one tank); none that day: nothing to back-fill. An admin delivery goes on the generator's
    const target=targetGenId?(rs.find(r=>r.generatorId===targetGenId)||(isOven({generatorId:targetGenId})?null:rs.find(r=>!isOven(r)))):(rs.find(r=>!isOven(r))||rs[0]);
    if(!target)return null;
    const oldAdded=target.dieselAdded||0;const newAdded=Math.max(0,oldAdded+delta);const d=newAdded-oldAdded;
    if(!d)return null;
    const body={diesel_added:newAdded};
    const kh=isKhGen((generators||[]).find(g=>g.id===target.generatorId));   // no daily flag: judged by month
    if(isOven(target)||kh){
      if(target.consumptionLitres!=null){const c=Math.max(0,Math.round(target.consumptionLitres+d));body.consumption_litres=c;if(!kh&&ovenUnits(target)>0)body.consumption_rate=Math.round(c/ovenUnits(target)*100)/100;}
    }else if(target.discrepancyLitres!=null){
      const disc=Math.round(target.discrepancyLitres-d);const theo=target.consumptionLitres;
      body.discrepancy_litres=disc;body.discrepancy_flag=!!(theo>0&&Math.abs(disc)/theo*100>20&&Math.abs(disc)>=25);
    }
    const row=await db.updateDieselReading(target.id,body);
    if(row&&setDieselReadings)setDieselReadings(prev=>prev.map(r=>r.id===target.id?toDR(row):r));
    return row;
  }catch(e){console.error("shiftReadingAdded:",e);return null;}
}
async function applyAcceptToReading(dist,dieselReadings,setDieselReadings,generators,targetGenId){
  return shiftReadingAdded({storeLoc:dist.storeLoc,date:dist.date,delta:dist.litres||0,targetGenId},dieselReadings,setDieselReadings,generators);
}
// Vehicle groups. The canonical list lives in app_settings.vehicle_groups
// (jsonb array) so it needs no migration; these are the seed defaults, merged
// with any group already on a vehicle so an existing group never disappears.
// Meter readings on fuel logs -- km on an odometer, hours on a generator's hour
// meter -- are NOT clean (Sept 2026, 3,259 vehicle logs):
//  - PLACEHOLDERS: staff type a repeated digit when they have no reading --
//    111111 (269x), 1111 (99x), 222222 (10x). Treated as no reading; naively the
//    fill after one shows +167,000 km and the one with it -166,000 km.
//  - NOT UPDATED: a reading equal to the last one (411 fills, mostly days
//    apart) means the meter wasn't read, not that the vehicle stood still.
//    "0 km" would be false, and would double the next fill's km/L.
//  - OUT-OF-SEQUENCE TYPOS: kept out by using the longest non-decreasing run of
//    real readings, which rejects a too-LOW and a too-HIGH typo alike.
const isPlaceholderReading=n=>{if(!n||n<=0)return true;const s=String(Math.round(n));return s.length>=4&&s.split("").every(c=>c===s[0]);};
// Returns Map(id -> {delta, litres, since, flag}). flag: "none" = no usable
// reading, "same" = not updated, "seq" = out of sequence. `litres` is the fuel
// added across the whole span (every fill since the last usable reading, this
// one included) so km/L stays right when a span covers several fills; `since`
// is the start date of such a span.
const meterDeltas=(logs)=>{
  const sorted=[...logs].sort((a,b)=>a.date.localeCompare(b.date)||(a.reading||0)-(b.reading||0)||String(a.id).localeCompare(String(b.id)));
  const real=sorted.filter(f=>!isPlaceholderReading(f.reading));
  const tails=[],tailAt=[],back=new Array(real.length).fill(-1);
  real.forEach((f,i)=>{let lo=0,hi=tails.length;while(lo<hi){const m=(lo+hi)>>1;if(tails[m]<=f.reading)lo=m+1;else hi=m;}tails[lo]=f.reading;tailAt[lo]=i;back[i]=lo>0?tailAt[lo-1]:-1;});
  const keep=new Set();for(let k=tails.length?tailAt[tails.length-1]:-1;k>=0;k=back[k])keep.add(real[k].id);
  const out=new Map();let last=null,lastIdx=-1,span=0;
  sorted.forEach((f,i)=>{
    span+=f.litres||0;
    if(isPlaceholderReading(f.reading)){out.set(f.id,{flag:"none"});return;}
    if(!keep.has(f.id)){out.set(f.id,{flag:"seq"});return;}
    if(last&&f.reading===last.reading){out.set(f.id,{flag:"same"});return;}
    out.set(f.id,last?{delta:f.reading-last.reading,litres:span,since:lastIdx===i-1?null:last.date}:{});
    last=f;lastIdx=i;span=0;
  });
  return out;
};
// A vehicle's usual km/L: the median over its measured fills, so one bad
// reading can't move it. Null until there are 5 fills to judge from.
const usualKmPerL=(deltas)=>{
  const r=[...deltas.values()].filter(d=>d.delta>0&&d.litres>0).map(d=>d.delta/d.litres).sort((a,b)=>a-b);
  return r.length>=5?r[Math.floor(r.length/2)]:null;
};
// Judge km/L against the vehicle's OWN usual, never a fleet-wide number: a
// King Long bus at 5 km/L is normal, a Hiace at 5 is not.
const kmPerLColor=(k,usual)=>!usual?"#161616":k<0.6*usual?"#DA1E28":k<0.8*usual?"#FF832B":"#24A148";
// Every fuel log's delta, computed over each asset's FULL history so a period
// report's first fill still measures from the fill before the period.
const allMeterDeltas=(fuelLogs)=>{
  const g={};(fuelLogs||[]).forEach(f=>{const k=(f.isGen?"g:":"v:")+f.asset;(g[k]=g[k]||[]).push(f);});
  const deltas=new Map(),usual=new Map();
  Object.entries(g).forEach(([k,L])=>{const d=meterDeltas(L);d.forEach((v,id)=>deltas.set(id,v));if(k.startsWith("v:"))usual.set(k.slice(2),usualKmPerL(d));});
  return {deltas,usual};
};
// --- Diesel usage by store ---------------------------------------------------
// A single diesel reading over this many litres is physically impossible. The
// largest legitimate one in 7,420 readings is 2,096 L; the next value up is a
// 3.4 million L typo (Ado 1, 30 Sep 2026: closing meter typed 352922 for
// 3529.22). Usage views set such readings aside and SAY so on screen -- they
// never sum them silently. Do NOT key this off hours: Akure 1's imported rows
// carry absurd hours (82,730 h/day) next to correct, measured litres.
const IMPLAUSIBLE_READING_L=5000;
const DIESEL_COLORS=["#0F62FE","#24A148","#FF832B","#8A3FFC","#DA1E28","#009D9A"];
const MON3=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const isoDaysAgo=n=>new Date(Date.now()-n*864e5).toISOString().split("T")[0];
// A meter reading that jumps impossibly far is usually a dropped decimal point.
// Returns the reading with the decimal restored if one fits, else null.
const suggestDecimal=(open,close,maxHours)=>{for(const d of [10,100,1000]){const v=close/d;if(v>=open&&v-open<=maxHours)return Math.round(v*100)/100;}return null;};
// What actually LEFT each tank, per reading (2026-10-05): the previous
// level + accepted deliveries + transfers IN (bakery gen -> oven) - transfers
// OUT - this level. This is "Used" everywhere: reports, both dashboards, the
// Generators page, Watchtower's rate check. consumption_litres is NOT: for a
// generator reading saved in the app it is hours x the generator's usual rate,
// i.e. what it SHOULD have used (Ondo CR Sep 2026: 432 L "used" while the tank
// fell 185 L; Akure 1 Jul-Oct: 1,995 L reported vs 5,832 L out of the tank).
// - SIGNED on purpose: a level typo (1000 -> 100 -> 990) is +900 then -890,
//   so any period's total is still start + deliveries - end (10 L). Clamping
//   each day at 0 would report 900 L. A negative day = the tank rose with no
//   delivery recorded.
// - A reading with no level (220 imported Ado Bakery oven rows, a few app
//   rows) uses its stored consumption and carries an ESTIMATED level forward,
//   so the next measured drop does not count those litres a second time.
// - An asset's first reading has nothing to measure from: stored figure.
// levelEst = the tank level after the reading: the typed level, or the
// carried estimate when none was typed (the daily stock sheet's closing).
// rateL = usedL per hour run (per batch for ovens); null when used is negative
// or the hours are impossible (negative, or over 48 h a day since the
// previous reading). App applies this once to the readings it hands every page.
// Transfers count from the day after the previous reading up to this one, so a
// transfer logged on a day the store took no reading is not counted as "used"
// (6 such transfers, 790 L, by Oct 2026); those before a tank's first reading
// are skipped.
// Tanks, not generators (tankKeyFn): a store's generators are chained as one
// tank in the order their readings were saved, and when two were logged on one
// day that day's drop is shared between them by their expected burn (hours x
// usual rate), so each one's L/hr stays meaningful and Used - Expected = the
// gap. openEst = the tank level the reading measured from (on a shared day: the
// tank's level BEFORE the day, for every reading of it); tfL = the transfers
// counted on it (signed: out is negative); tank = its tank key; tankDay (shared
// days only) = {gens, open, added, tf, close, used} for the whole tank that day.
// An oven's diesel is spread over the bread batches AND the pans it fired; a pan
// fired counts like a batch (Makinde, 2026-10-14), so its rate is litres per
// (batches + pans). Readings from before pans were recorded have only batches.
const ovenUnits=r=>(Number(r.batchesProduced)||0)+(Number(r.pansFired)||0);
// HOUR METERS THAT COUNT IN THOUSANDS OF HOURS (2026-11-04). Akure 4's panel
// shows "15.79 Kh" = about 15,790 hours and moves only in steps of 0.01, i.e.
// once every 10 hours of running: most days show no change, then one day jumps
// 10 h. A single day can't be judged on such a meter -- the daily check read
// 0.01 as 0.01 hours, so every day the meter ticked was flagged for the whole
// day's diesel (10 false flags Jul-Nov 2026) and the days between were never
// judged. generators.meter_unit='kh' marks one. Staff type what the panel shows
// and the reading stores it as typed; withTankUsed gives the app real hours
// (hoursRun x 1000, meterKh on the reading). It is judged by calendar MONTH
// instead (khMonths): the diesel that left its tank against the hours the meter
// moved, give or take one 10-hour step, at its usual rate over the 3 months
// before. A month is flagged only when the diesel is over 20% above the MOST
// those hours could burn (and by 25 L or more) -- the same 20% / 25 L rule as a day.
const KH_STEP_H=10;
// METER CHANGED (20261216_meter_changes.sql): the panel was repaired / replaced /
// reset and now shows another figure (Okitipupa CR: 2,357.5 against a last logged
// 1,935.81). From its day on, the generator's first reading opens at the new
// figure instead of its last closing, so the jump is never counted as hours run.
// meterChangeFor -> the change a reading on `date` opens on: recorded on or before
// that day and after the generator's previous reading (null = opens as usual).
const meterChangeFor=(changes,genId,date,prevDate)=>(changes||[]).filter(c=>c.generatorId===genId&&c.date<=date&&(!prevDate||prevDate<c.date)).sort((a,b)=>b.date.localeCompare(a.date))[0]||null;
// marks the reading that opened on each change (meterChange), for the tables and khMonths
const markMeterChanges=(readings,changes)=>{if(!(changes||[]).length)return readings;const by=new Map();
  [...changes].sort((a,b)=>a.date.localeCompare(b.date)).forEach(c=>{let f=null;
    (readings||[]).forEach(r=>{if(r.generatorId===c.generatorId&&r.date>=c.date&&(!f||r.date<f.date))f=r;});
    if(f&&(f.genHoursOpening??0)===c.newReading)by.set(f.id,c);});
  return by.size?readings.map(r=>by.has(r.id)?{...r,meterChange:by.get(r.id)}:r):readings;};
const MeterChangedTag=({r})=>r.meterChange?<span title={`Meter changed from ${fmtDayLabel(r.meterChange.date)}: ${r.meterChange.oldReading!=null?r.meterChange.oldReading.toLocaleString():"?"} to ${r.meterChange.newReading.toLocaleString()} (${r.meterChange.reason}). The jump is not counted as hours run.`} style={{marginLeft:5,fontSize:9.5,fontWeight:700,padding:"2px 6px",borderRadius:4,background:"#FFF3E0",color:"#B45309",whiteSpace:"nowrap"}}>METER CHANGED</span>:null;
const meterScaleOf=g=>(g&&g.meterUnit==="kh")?1000:1;
const isKhGen=g=>meterScaleOf(g)>1;
// -> one row per month, newest first: {month, used, m0, m1, hours, rate, usual,
// lo, hi, check: "ok" | "more" | "less" | "none", extra, short, partial}
const khMonths=(readings,gen,today)=>{
  if(!gen)return[];const sc=meterScaleOf(gen);const thisMonth=String(today||new Date().toISOString()).slice(0,7);
  const rs=(readings||[]).filter(r=>r.generatorId===gen.id&&r.date).sort((a,b)=>a.date.localeCompare(b.date)||String(a.createdAt||"").localeCompare(String(b.createdAt||"")));
  if(!rs.length)return[];
  // the meter as last read sensibly: never backwards, never more than 48 h a day (a typo is skipped)
  let v=rs[0].genHoursOpening!=null?rs[0].genHoursOpening:null,vd=rs[0].date;
  const out=[];let cur=null;
  rs.forEach(r=>{const m=r.date.slice(0,7);
    if(!cur||cur.month!==m){cur={month:m,used:0,m0:v,m1:v,jump:0};out.push(cur);}
    if(r.meterChange){if(v!=null)cur.jump+=r.meterChange.newReading-v;v=r.meterChange.newReading;vd=r.date;if(cur.m0==null)cur.m0=v;}
    const c=r.genHoursClosing;
    if(c!=null){const days=Math.max(1,Math.round((new Date(r.date)-new Date(vd))/864e5));
      if(v==null){v=c;vd=r.date;if(cur.m0==null)cur.m0=c;}
      else if(c>=v&&(c-v)*sc<=48*days){v=c;vd=r.date;}}
    cur.m1=v;if(r.usedL!=null)cur.used+=r.usedL;});
  const prevMonths=(m,k)=>{const d=new Date(m+"-01T00:00:00Z");const a=[];for(let i=1;i<=k;i++){const x=new Date(d);x.setUTCMonth(x.getUTCMonth()-i);a.push(x.toISOString().slice(0,7));}return a;};
  out.forEach(o=>{o.hours=(o.m0!=null&&o.m1!=null)?Math.round((o.m1-o.m0-(o.jump||0))*sc):null;o.partial=o.month>=thisMonth;
    o.rate=(o.hours!=null&&o.hours>=KH_STEP_H)?o.used/o.hours:null;});
  out.forEach(o=>{const win=prevMonths(o.month,3);const ps=out.filter(x=>win.includes(x.month)&&x.hours!=null);
    const H=ps.reduce((a,x)=>a+x.hours,0),U=ps.reduce((a,x)=>a+x.used,0);
    o.usual=H>=5*KH_STEP_H&&U>0?U/H:null;o.check="none";
    if(o.usual==null||o.hours==null)return;
    o.lo=Math.max(0,o.hours-KH_STEP_H)*o.usual;o.hi=(o.hours+KH_STEP_H)*o.usual;o.check="ok";
    if(o.used>o.hi*1.2&&o.used-o.hi>=25){o.check="more";o.extra=Math.round(o.used-o.hi);}
    else if(o.used<o.lo*0.8&&o.lo-o.used>=25){o.check="less";o.short=Math.round(o.lo-o.used);}});
  return out.reverse();
};
const withTankUsed=(readings,transfers,generators,baselines)=>{
  const K=tankKeyFn(generators);
  const gm=new Map((generators||[]).map(g=>[g.id,g]));const bl={};(baselines||[]).forEach(b=>{bl[b.generator_id]=Number(b.avg_litres_per_hour)||null;});
  const ev={};
  (transfers||[]).forEach(t=>{const L=t.litres||0;
    if(t.sourceGenId||t.storeLoc){const k=K(t.sourceGenId,t.storeLoc);(ev[k]=ev[k]||[]).push({date:t.date,d:-L});}
    if(t.destType==="oven"&&t.destId){const k=K(t.destId,t.storeLoc);(ev[k]=ev[k]||[]).push({date:t.date,d:L});}});
  Object.values(ev).forEach(a=>a.sort((x,y)=>(x.date||"").localeCompare(y.date||"")));
  const by={};(readings||[]).forEach(r=>{const k=K(r.generatorId,r.storeLoc);(by[k]=by[k]||[]).push(r);});
  const res=new Map();
  Object.entries(by).forEach(([k,arr])=>{
    arr.sort((a,b)=>(a.date||"").localeCompare(b.date||"")||String(a.createdAt||"").localeCompare(String(b.createdAt||""))||String(a.id).localeCompare(String(b.id)));
    let est=null,prevDate=null;const evs=ev[k]||[];let i=0;const genLast={};
    arr.forEach(r=>{let tf=0;
      while(i<evs.length&&evs[i].date<=r.date){if(prevDate!=null||evs[i].date===r.date)tf+=evs[i].d;i++;}
      const flow=(r.dieselAdded||0)+tf;
      const lvl=r.dieselLevelActual;
      const openEst=est;
      const usedL=(est!=null&&lvl!=null)?Math.round(est+flow-lvl):(r.consumptionLitres??null);
      est=lvl!=null?lvl:(est!=null?est+flow-(usedL||0):null);
      const pg=genLast[r.generatorId];   // hours come from the generator's own meter
      const days=pg?Math.max(1,Math.round((new Date(r.date)-new Date(pg))/864e5)):1;
      prevDate=r.date;genLast[r.generatorId]=r.date;
      res.set(r,{usedL,days,tank:k,tfL:tf,openEst:openEst==null?null:Math.round(openEst),levelEst:est==null?null:Math.round(est)});});
    // two of the store's generators logged on one day: share the day's drop by expected burn
    if(k.startsWith("gens:")){const day={};arr.forEach(r=>{(day[r.date]=day[r.date]||[]).push(r);});
      Object.values(day).forEach(rs=>{if(rs.length<2)return;const o=rs.map(r=>res.get(r));
        // Akure 1, Dec 2026: Generator 1 logged at 07:42 then Generator 2 at 07:43 showed Generator 2
        // "opening" at Generator 1's closing of the SAME day (open = close, yet 117 L used)
        const day={gens:rs.map(r=>r.generatorId),open:o[0].openEst,close:o[o.length-1].levelEst,
          added:rs.reduce((a,r)=>a+(r.dieselAdded||0),0),tf:o.reduce((a,x)=>a+(x.tfL||0),0),used:null};
        o.forEach(x=>{x.openEst=day.open;x.day=day;});
        if(o.some(x=>x.usedL==null))return;
        day.used=o.reduce((a,x)=>a+x.usedL,0);
        const w=rs.map((r,j)=>{const g=gm.get(r.generatorId);const hh=r.hoursRun*meterScaleOf(g);return(hh>0&&hh<=48*o[j].days)?hh*(bl[r.generatorId]||(g&&g.tank?g.tank/10:15)):0;});
        const W=w.reduce((a,x)=>a+x,0);if(!(W>0))return;
        const tot=day.used;let left=tot;
        o.forEach((x,j)=>{const u=(j===o.length-1?left:Math.round(tot*w[j]/W))||0;left-=u;x.usedL=u;});});}
  });
  return (readings||[]).map(r=>{const x=res.get(r);const g=gm.get(r.generatorId);const kh=isKhGen(g);
    const h=kh?Math.round(r.hoursRun*meterScaleOf(g)*100)/100:r.hoursRun;const u=x.usedL;
    // a kilo-hour meter moves in 10-hour steps: a day's L/hr means nothing (judged by month, khMonths)
    const rateL=(u==null||u<0||kh)?null:ovenUnits(r)>0?Math.round(u/ovenUnits(r)*100)/100:(h>0&&h<=48*x.days)?Math.round(u/h*100)/100:null;
    return{...r,usedL:u,rateL,levelEst:x.levelEst,openEst:x.openEst,tfL:x.tfL,tank:x.tank,...(x.day?{tankDay:x.day}:{}),...(kh?{hoursRun:h,meterKh:true}:{})};});
};
// Grid (NEPA) power, from the power on/off log (power_periods). Times and
// days are NIGERIAN (WAT = UTC+1, no daylight saving) for every viewer: the
// stores' phones are on WAT, but an admin PC may not be (Makinde's reports
// America/Toronto), and the device's own zone would shift every time by 5 h
// and split days at the wrong midnight. A period still on counts up to now.
const WAT_MS=36e5;
const ngDate=t=>new Date(new Date(t).getTime()+WAT_MS).toISOString().slice(0,10);
const dayBounds=d=>{const a=new Date(d+"T00:00:00+01:00").getTime();return[a,a+864e5];};
const nextDayStr=d=>ngDate(new Date(d+"T12:00:00+01:00").getTime()+864e5);
const daysFromTo=(a,b)=>{const out=[];let d=a;while(d<=b&&out.length<400){out.push(d);d=nextDayStr(d);}return out;};
const powerOnDay=(periods,store,date,now=Date.now())=>{const[d0,d1]=dayBounds(date);let ms=0,count=0;
  (periods||[]).forEach(p=>{if(p.storeLoc!==store)return;const a=new Date(p.onAt).getTime(),b=p.offAt?new Date(p.offAt).getTime():now;const s=Math.max(a,d0),e=Math.min(b,d1);if(e>s){ms+=e-s;count++;}});
  return{ms,count,hours:Math.round(ms/36e4)/10};};
// Same, for every store and day at once: {"store|date": {ms,count}} (tables).
const powerHoursByDay=(periods,now=Date.now())=>{const m={};
  (periods||[]).forEach(p=>{let a=new Date(p.onAt).getTime();const b=p.offAt?new Date(p.offAt).getTime():now;
    while(a<b){const d=ngDate(a);const e=Math.min(b,dayBounds(d)[1]);if(e<=a)break;const o=m[p.storeLoc+"|"+d]=m[p.storeLoc+"|"+d]||{ms:0,count:0};o.ms+=e-a;o.count++;a=e;}});
  return m;};
const fmtDur=ms=>{const m=Math.max(0,Math.round(ms/6e4));const h=Math.floor(m/60),mm=m%60;return h?(h+" h"+(mm?" "+mm+" min":"")):mm+" min";};
const fmtClock=iso=>new Date(iso).toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit",timeZone:"Africa/Lagos"});
const fmtDayLabel=d=>new Date(d+"T12:00:00+01:00").toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short",timeZone:"Africa/Lagos"});
const nowHM=()=>fmtClock(new Date().toISOString());
const atLocal=(date,hm)=>new Date(date+"T"+hm+":00+01:00").getTime();
// nepa_period_logs (the daily NEPA meter): the old form saved closing - opening
// as total_hours whenever staff left hours blank, so ~270 entries hold METER
// UNITS in the hours field (Ado 3 "367 h" = 268,283 - 267,916). A total that
// equals the meter difference is treated as "no hours recorded".
const nplUnits=n=>(n&&n.meterOpening!=null&&n.meterClosing!=null)?Math.round((n.meterClosing-n.meterOpening)*10)/10:null;
const nplHours=n=>{const u=nplUnits(n);return(n&&n.totalHours&&!(u!=null&&Math.abs(n.totalHours-u)<0.05))?n.totalHours:null;};
// NEPA (PHCN) vs GENERATOR (2026-11-17, Makinde; PHCN = NEPA, the grid). For
// each store and day: the hours PHCN says it supplied (nepa_supply -- typed or
// pasted from Internal Control's PHCN analysis), the hours the store recorded
// itself (the power on/off log, else that day's NEPA meter entry, else the daily
// reading's NEPA hours; 0 = not recorded) and the generator hours from the
// readings. A day only has 24 hours, so PHCN + generator over 24 means the
// generator ran while PHCN says power was on ("overlap"), counted from
// OVERLAP_MIN_H (the sheet's figures are rounded). Not judged: a reading whose
// hours cover several days (the generator was not logged the day before) and a
// thousands-of-hours (Kh) meter (10-hour steps). PHCN's hours are per FEEDER, so
// a store can be without usable power while its feeder is on -- a question to
// ask, not proof.
const OVERLAP_MIN_H=1;
const corrOf=(xs,ys)=>{const n=xs.length;if(n<5)return null;const mx=xs.reduce((a,b)=>a+b,0)/n,my=ys.reduce((a,b)=>a+b,0)/n;let sxy=0,sxx=0,syy=0;
  for(let i=0;i<n;i++){sxy+=(xs[i]-mx)*(ys[i]-my);sxx+=(xs[i]-mx)**2;syy+=(ys[i]-my)**2;}return sxx>0&&syy>0?Math.round(sxy/Math.sqrt(sxx*syy)*100)/100:null;};
const followWord=r=>r==null?"-":r<=-0.7?"Yes":r<=-0.4?"Partly":"No";
const powerCheck=({readings,generators,baselines,supply,powerPeriods,nepaLogs,stores,from,to})=>{
  const inStore=st=>!stores||!stores.length||stores.includes(st);
  const gm=new Map((generators||[]).map(g=>[g.id,g]));const isGen=id=>{const g=gm.get(id);return!!g&&g.assetType!=="oven";};
  const bl={};(baselines||[]).forEach(b=>{bl[b.generator_id]=Number(b.avg_litres_per_hour)||null;});
  const sup={};(supply||[]).forEach(x=>{sup[x.storeLoc+"|"+x.date]=x;});
  const pw=powerHoursByDay(powerPeriods);
  const npl={};(nepaLogs||[]).forEach(n=>{if(n.fromDate===n.toDate)npl[n.storeLoc+"|"+n.toDate]=n;});
  const prevOf={},byGen={};(readings||[]).forEach(r=>{if(isGen(r.generatorId))(byGen[r.generatorId]=byGen[r.generatorId]||[]).push(r);});
  Object.values(byGen).forEach(a=>{a.sort((x,y)=>x.date.localeCompare(y.date)||String(x.createdAt||"").localeCompare(String(y.createdAt||"")));a.forEach((r,i)=>{prevOf[r.id]=i?a[i-1].date:null;});});
  const rd={};(readings||[]).forEach(r=>{if(r.date>=from&&r.date<=to&&isGen(r.generatorId)&&inStore(r.storeLoc))(rd[r.storeLoc+"|"+r.date]=rd[r.storeLoc+"|"+r.date]||[]).push(r);});
  const keys=new Set([...Object.keys(rd),...(supply||[]).filter(x=>x.date>=from&&x.date<=to&&inStore(x.storeLoc)).map(x=>x.storeLoc+"|"+x.date)]);
  const gapDays=(a,b)=>Math.round((new Date(b+"T12:00:00Z")-new Date(a+"T12:00:00Z"))/864e5);
  const r1=x=>x==null?null:Math.round(x*10)/10;
  const days=[...keys].map(k=>{const i=k.lastIndexOf("|");const store=k.slice(0,i),date=k.slice(i+1);const rs=rd[k]||[];const x=sup[k];
    const p=pw[k],n=npl[k];const rn=Math.max(0,...rs.map(r=>Number(r.nepaHours)||0));
    let rec=p?{h:p.ms/36e5,src:"power log"}:(n&&nplHours(n)!=null)?{h:nplHours(n),src:"NEPA meter"}:rn>0?{h:rn,src:"daily reading"}:null;
    let recNote="";if(rec&&rec.h>24){recNote="the store's NEPA hours ("+r1(rec.h)+") are over 24 - a typo";rec=null;}
    const gen=rs.length?r1(rs.reduce((a,r)=>a+(Number(r.hoursRun)||0),0)):null;   // to 0.1 h, so the sums on screen add up
    const kh=rs.some(r=>r.meterKh);
    const covers=rs.reduce((m,r)=>{const pd=prevOf[r.id];return pd?Math.max(m,gapDays(pd,date)):m;},1);
    const used=rs.length?rs.reduce((a,r)=>a+(r.usedL!=null?r.usedL:0),0):null;
    const ran=rs.filter(r=>(Number(r.hoursRun)||0)>0&&bl[r.generatorId]);const hw=ran.reduce((a,r)=>a+Number(r.hoursRun),0);
    const base=hw>0?ran.reduce((a,r)=>a+Number(r.hoursRun)*bl[r.generatorId],0)/hw:(rs.map(r=>bl[r.generatorId]).find(Boolean)||null);
    const phcn=x?x.hours:null;
    const judged=phcn!=null&&gen!=null&&!kh&&covers<=1;
    const total=judged?phcn+gen:null;   // not shown for days that are not judged (several days of hours, Kh meter)
    const overlap=judged?Math.max(0,total-24):null;
    const flag=overlap!=null&&overlap>=OVERLAP_MIN_H;
    const note=[!rs.length?"no generator reading":kh?"meter counts in thousands of hours (10-hour steps)":covers>1?"generator hours cover "+covers+" days (not logged the day before)":phcn==null?"no PHCN hours":"",recNote].filter(Boolean).join("; ");
    return{store,date,phcn,rec:rec?r1(rec.h):null,recSrc:rec?rec.src:null,gen,kh,used:used!=null?Math.round(used):null,total:r1(total),
      overlap:overlap!=null?r1(overlap):null,flag,overlapL:flag&&base?overlap*base:0,base,judged,note};})
    .sort((a,b)=>b.date.localeCompare(a.date)||a.store.localeCompare(b.store));
  const byS={};days.forEach(d=>{(byS[d.store]=byS[d.store]||[]).push(d);});
  const avg=(arr,f)=>arr.length?r1(arr.reduce((t,d)=>t+f(d),0)/arr.length):null;
  const storesOut=Object.entries(byS).map(([store,a])=>{const j=a.filter(d=>d.judged),ph=a.filter(d=>d.phcn!=null),fl=j.filter(d=>d.flag);
    return{store,phcnDays:ph.length,judged:j.length,avgPhcn:avg(ph,d=>d.phcn),avgRec:avg(a.filter(d=>d.rec!=null),d=>d.rec),recDiff:avg(a.filter(d=>d.rec!=null&&d.phcn!=null),d=>d.rec-d.phcn),
      avgGen:avg(j,d=>d.gen),overlapDays:fl.length,overlapH:r1(fl.reduce((t,d)=>t+d.overlap,0)),overlapL:fl.reduce((t,d)=>t+d.overlapL,0),r:corrOf(j.map(d=>d.phcn),j.map(d=>d.gen))};})
    .sort((a,b)=>b.overlapH-a.overlapH||a.store.localeCompare(b.store));
  const all=days.filter(d=>d.judged),fl=all.filter(d=>d.flag);
  return{days,stores:storesOut,judged:all.length,overlapDays:fl.length,overlapH:r1(fl.reduce((t,d)=>t+d.overlap,0))||0,overlapL:fl.reduce((t,d)=>t+d.overlapL,0),r:corrOf(all.map(d=>d.phcn),all.map(d=>d.gen))};
};
// DAILY STOCK. Diesel moves main tank -> distribution tanker -> store tanks.
// THE STOCK SHEET (Makinde, 2026-10-12 -- replaces "the books never take a
// count" of 2026-10-08): like any stock sheet, a count BECOMES the stock. The main
// tank is read in the MORNING (before loading), so its count is that day's
// OPENING; a tanker check is what is left at the END of the day, so it is that
// day's CLOSING; every later day rolls on from the counted figure. What the books
// expected is kept beside it ("should be") and the difference is that count's
// VARIANCE. Variances add up, main tank and tanker together (one stock: diesel
// left in the tanker offsets diesel missing from the main tank), into "not yet
// explained" (netVar) until the Super Admin accepts the shortfall as a loss
// (diesel_losses) -- which only signs it off; it does NOT move the stock again.
// Books before tracking starts (the first main count) come from the purchases:
// everything bought into the main tank minus everything delivered from it. A
// purchase delivered STRAIGHT TO STORES never enters the main tank, and a
// delivery straight from a supplier never leaves the tanker. A purchase pumped
// STRAIGHT INTO THE DIESEL TANKER (2026-11-03) adds to the tanker, not the main
// tank (both are one stock, so it adds to the total too). The tanker is taken
// as empty when tracking starts. Any difference is red (no tolerance -- Makinde).
const MAIN_TOL_L=0;
const TANKER_TOL_L=0;
const depotLedger=({checks,loads,purchases,deliveries,losses,today})=>{
  const main=(checks||[]).filter(c=>c.tank==="main").sort((a,b)=>a.date.localeCompare(b.date));
  if(!main.length)return{start:null,days:[],mainNow:null,tankerNow:null,lastMain:null,lastTanker:null,mainVar:null,tankerVar:null,netVar:null,adjusted:0,accepted:0,counts:[]};
  const start=main[0].date;
  const into=p=>p.destination!=="direct";
  const viaTanker=d=>d.source!=="direct";
  const toTanker=p=>p.destination==="tanker";
  let total=0;   // main tank + tanker
  (purchases||[]).forEach(p=>{if(into(p)&&p.date<start)total+=p.litresReceived??p.litres;});
  (deliveries||[]).forEach(d=>{if(viaTanker(d)&&d.date<start)total-=d.litres||0;});
  const sumBy=(arr,f)=>{const m={};(arr||[]).forEach(x=>{if(x.date>=start)m[x.date]=(m[x.date]||0)+f(x);});return m;};
  const bought=sumBy((purchases||[]).filter(p=>into(p)&&!toTanker(p)),p=>p.litresReceived??p.litres);
  const boughtT=sumBy((purchases||[]).filter(toTanker),p=>p.litresReceived??p.litres);
  const loaded=sumBy((loads||[]).filter(l=>l.kind!=="return"),l=>l.litres);
  const returned=sumBy((loads||[]).filter(l=>l.kind==="return"),l=>l.litres);
  const delivered=sumBy((deliveries||[]).filter(viaTanker),d=>d.litres);
  const lostOn=sumBy(losses||[],l=>l.litres);   // shown on the sheet only: a loss signs a variance off, it moves no stock
  const chk={};(checks||[]).forEach(c=>{chk[c.tank+"|"+c.date]=c;});
  let tank=0,adjusted=0;const days=[],counts=[];
  for(const d of daysFromTo(start,today>start?today:start)){
    const row={date:d,bought:bought[d]||0,boughtTanker:boughtT[d]||0,loaded:loaded[d]||0,returned:returned[d]||0,delivered:delivered[d]||0,lost:lostOn[d]||0};
    const bookMain=total-tank;row.mainExpected=Math.round(bookMain);
    const mc=chk["main|"+d];
    if(mc){row.mainCheck=mc;row.mainBooks=Math.round(bookMain);row.mainDiff=Math.round(mc.litres-bookMain);total+=mc.litres-bookMain;adjusted+=row.mainDiff;counts.push({tank:"main",date:d,litres:mc.litres,books:row.mainBooks,diff:row.mainDiff});}
    row.mainOpen=Math.round(total-tank);row.tankerOpen=Math.round(tank);
    total+=row.bought+row.boughtTanker-row.delivered;
    tank+=row.boughtTanker+row.loaded-row.returned-row.delivered;
    row.tankerExpected=Math.round(tank);
    const tc=chk["tanker|"+d];
    if(tc){row.tankerCheck=tc;row.tankerBooks=Math.round(tank);row.tankerDiff=Math.round(tc.litres-tank);total+=tc.litres-tank;tank=tc.litres;adjusted+=row.tankerDiff;counts.push({tank:"tanker",date:d,litres:tc.litres,books:row.tankerBooks,diff:row.tankerDiff});}
    row.mainEnd=Math.round(total-tank);row.tankerEnd=Math.round(tank);
    days.push(row);}
  const last=days[days.length-1];
  const lastMain=[...days].reverse().find(r=>r.mainCheck)||null,lastTanker=[...days].reverse().find(r=>r.tankerCheck)||null;
  const accepted=(losses||[]).reduce((a,l)=>a+(l.litres||0),0);
  // not yet explained, main tank + tanker together: every count's variance since
  // tracking started, less the shortfall the Super Admin has accepted
  const netVar=Math.round(adjusted+accepted);
  return{start,days,mainNow:last?last.mainEnd:null,tankerNow:last?last.tankerEnd:null,lastMain,lastTanker,
    mainVar:lastMain?lastMain.mainDiff:null,tankerVar:lastTanker?lastTanker.tankerDiff:null,netVar,adjusted:Math.round(adjusted),accepted,counts};
};
// COUNTED DAYS ARE LOCKED (2026-10-07, Makinde): once a count is recorded,
// anything that would change the figure it was checked against can only be
// changed by the Super Admin. Same rule as the database (fp_guard_stock_lock,
// 20261013_stock_lock.sql) -- this copy only hides buttons and explains. The main
// tank is counted in the MORNING, so it covers main-tank purchases and tanker
// loadings dated BEFORE its day; a tanker check is the END of its day, so it
// covers loadings and tanker deliveries up to and including it; deliveries from
// before tracking started (the first main count) set the opening stock. Straight-
// to-store purchases and deliveries never touch either tank and stay open. A
// purchase pumped straight into the diesel tanker is covered like a tanker
// delivery: on/before the latest tanker check, or before tracking started.
const stockLock=(checks)=>{
  const ds=t=>(checks||[]).filter(c=>c.tank===t).map(c=>c.date).sort();
  const m=ds("main"),k=ds("tanker");
  const first=m[0]||null,lastMain=m[m.length-1]||null,lastTank=k[k.length-1]||null;
  return{first,lastMain,lastTank,
    purchase:p=>!!(p&&(p.destination==="tanker"?((first&&p.date<first)||(lastTank&&p.date<=lastTank)):p.destination!=="direct"&&lastMain&&p.date<lastMain)),
    delivery:d=>!!(d&&d.source!=="direct"&&((first&&d.date<first)||(lastTank&&d.date<=lastTank))),
    load:l=>!!(l&&((lastMain&&l.date<lastMain)||(lastTank&&l.date<=lastTank))),
    why:"Locked - this stock has already been counted. Only the Super Admin can change it."};
};
// The change history (audit_log, Super Admin only) turned into "changed after the
// count": every add / change / delete made AFTER a count was recorded to a record
// that count depends on (same coverage as stockLock). Acceptance, notes, prices
// and photos change no litres and are left out. Newest first.
const STOCK_AUDIT_TABLES=["diesel_distributions","diesel_purchases","tanker_loads","diesel_stock_checks"];
const changesAfterCounts=(audit,checks)=>{
  const mains=(checks||[]).filter(c=>c.tank==="main"),tanks=(checks||[]).filter(c=>c.tank==="tanker");
  const first=mains.map(c=>c.date).sort()[0];
  if(!first)return[];
  const KEYS={diesel_distributions:["date","litres","source","store_location","purchase_id"],diesel_purchases:["date","litres","litres_received","destination"],tanker_loads:["date","litres","kind"],diesel_stock_checks:["date","litres","tank"]};
  const Lt=v=>v==null?"?":Math.round(Number(v)).toLocaleString()+" L";
  const day=d=>d?fmtDayLabel(d):"?";
  const rec=x=>x.litres_received??x.litres;
  const out=[];
  (audit||[]).forEach(a=>{
    const t=a.table_name,o=a.old_data||null,n=a.new_data||null,keys=KEYS[t];
    if(!keys||(!o&&!n))return;
    if(o&&n&&keys.every(k=>String(o[k]??"")===String(n[k]??"")))return;
    const at=new Date(a.at).getTime();const hits=new Map();
    const hit=c=>{if(c&&new Date(c.createdAt).getTime()<at)hits.set(c.tank+"|"+c.date,c);};
    if(t==="diesel_stock_checks"){if(!o)return;hit({tank:o.tank,date:o.date,createdAt:o.created_at});}
    else[o,n].filter(Boolean).forEach(v=>{const d=v.date;
      if(t==="diesel_distributions"){if(v.source==="direct")return;if(d<first)mains.forEach(hit);else tanks.filter(c=>c.date>=d).forEach(hit);}
      else if(t==="diesel_purchases"){if(v.destination==="direct")return;if(v.destination==="tanker"){if(d<first)mains.forEach(hit);else tanks.filter(c=>c.date>=d).forEach(hit);}else mains.filter(c=>c.date>d).forEach(hit);}
      else{mains.filter(c=>c.date>d).forEach(hit);tanks.filter(c=>c.date>=d).forEach(hit);}});
    if(!hits.size)return;
    const v=n||o;const ch=(k,f)=>o&&n&&String(o[k]??"")!==String(n[k]??"")?f(o[k])+" \u2192 "+f(n[k]):null;
    let text;
    if(t==="diesel_distributions"){const head="Delivery to "+v.store_location+" on "+day(v.date);
      text=!o?head+" added ("+Lt(n.litres)+")":!n?head+" ("+Lt(o.litres)+") deleted":head+": "+[ch("litres",Lt),ch("date",day),ch("store_location",x=>x),ch("source",x=>x||"tanker")].filter(Boolean).join(", ");}
    else if(t==="diesel_purchases"){const head="Purchase from "+(v.supplier||"?")+" on "+day(v.date);
      text=!o?head+" added ("+Lt(rec(n))+")":!n?head+" ("+Lt(rec(o))+") deleted":head+": "+[rec(o)!==rec(n)?Lt(rec(o))+" \u2192 "+Lt(rec(n)):null,ch("date",day),ch("destination",x=>x==="direct"?"straight to stores":x==="tanker"?"diesel tanker":"main tank")].filter(Boolean).join(", ");}
    else if(t==="tanker_loads"){const head=(v.kind==="return"?"Poured back into the main tank":"Diesel tanker loading")+" on "+day(v.date);
      text=!o?head+" added ("+Lt(n.litres)+")":!n?head+" ("+Lt(o.litres)+") deleted":head+": "+[ch("litres",Lt),ch("date",day)].filter(Boolean).join(", ");}
    else{const head=(o.tank==="main"?"Main tank count":"Diesel tanker check")+" for "+day(o.date);
      text=!n?head+" ("+Lt(o.litres)+") deleted":head+": "+[ch("litres",Lt),ch("date",day)].filter(Boolean).join(", ");}
    const note=n&&n.notes&&/\[\d{4}-\d\d-\d\d/.test(n.notes)&&n.notes!==(o&&o.notes)?n.notes:"";
    out.push({at:a.at,who:a.user_name||(a.user_role==="backend"?"Database fix (no login)":"Unknown"),role:a.user_role,text,note,
      counts:[...hits.values()].sort((x,y)=>x.date.localeCompare(y.date)||x.tank.localeCompare(y.tank))});
  });
  return out.sort((x,y)=>String(y.at).localeCompare(String(x.at)));
};
// Diesel in the diesel tanker is MIXED (2026-11-07, Makinde): a delivery from the
// diesel tanker is not "from" one purchase -- it is paid for from the purchases
// first in, first out. A delivery stores the purchase it STARTS on (purchase_id =
// the oldest purchase with diesel left when it was saved); when it is bigger than
// what that purchase has left, the rest is charged to the next purchases in date
// order (dated on or before the delivery). Worked out from all the records every
// time, so changing or deleting an older delivery re-flows the later ones.
// Straight-to-store deliveries are charged to their own purchase only. Litres no
// purchase can cover stay "uncovered" (e.g. diesel a count found).
// DIESEL STILL IN THE MAIN TANK CANNOT PAY FOR A TANKER DELIVERY (2026-11-09,
// Makinde: STEM ENERGY was charged 33 L while all of it sat in the main tank and
// the tanker still had 124 L). With the depotLedger passed in, each delivery only
// sees what had left the main tank by the END OF ITS OWN DAY: the main tank's
// balance that day is taken to be the NEWEST purchases (the oldest go out first),
// so a later loading never reaches back to an earlier delivery.
const _allocNone=[],_allocCache=new WeakMap();
const allocateDeliveries=({purchases,deliveries,losses,ledger})=>{
  const P=purchases||_allocNone,D=deliveries||_allocNone,L=losses||_allocNone,G=ledger||null;
  const hit=_allocCache.get(D);if(hit&&hit.P===P&&hit.L===L&&hit.G===G)return hit.r;
  const byId={},room={};P.forEach(p=>{byId[p.id]=p;room[p.id]=(p.litresReceived??p.litres)||0;});
  L.forEach(l=>{if(l.purchaseId&&room[l.purchaseId]!=null)room[l.purchaseId]-=(l.litres||0);});
  const byPurchase={},parts={},uncovered={};
  const charge=(d,pid,l)=>{if(!(l>0))return;byPurchase[pid]=(byPurchase[pid]||0)+l;if(room[pid]!=null)room[pid]-=l;(parts[d.id]=parts[d.id]||[]).push({purchaseId:pid,litres:l});};
  const ord=(a,b)=>(a.date||"").localeCompare(b.date||"")||String(a.createdAt||"").localeCompare(String(b.createdAt||""));
  const line=P.filter(p=>p.destination!=="direct"&&p.supplier!=="STOCK RECONCILIATION").sort(ord);
  const mainOn={},heldBy={};if(G&&G.days)G.days.forEach(r=>{mainOn[r.date]=r.mainEnd;});
  const heldOn=date=>{if(heldBy[date])return heldBy[date];const h={};   // litres of each purchase still in the main tank at the end of this day
    if(G&&G.start&&date>=G.start){let m=Math.max(0,mainOn[date]??G.mainNow??0);
      for(let i=line.length-1;i>=0&&m>0;i--){const q=line[i];if(q.destination==="tanker"||(q.date||"")>date)continue;const t=Math.min(m,(q.litresReceived??q.litres)||0);h[q.id]=t;m-=t;}}
    return heldBy[date]=h;};
  const free=(p,date)=>Math.max(0,room[p.id]-(heldOn(date)[p.id]||0));   // reached the diesel tanker and not yet charged
  [...D].sort(ord).forEach(d=>{if(!d.purchaseId)return;const l=d.litres||0,p=byId[d.purchaseId];
    if(!p||d.source==="direct"||p.destination==="direct"){charge(d,d.purchaseId,l);return;}   // a supplier's own delivery: that purchase only
    const t=Math.min(l,free(p,d.date));charge(d,p.id,t);let rest=l-t;if(rest<=0.001)return;   // strictly in date order: an earlier delivery's overflow comes before a later delivery
    for(const q of line.slice(line.findIndex(x=>x.id===p.id)+1)){if(rest<=0.001||(q.date||"")>(d.date||""))break;const u=Math.min(rest,free(q,d.date));if(u>0){charge(d,q.id,u);rest-=u;}}
    if(rest>0.001)uncovered[d.id]=rest;});
  const r={byPurchase,parts,uncovered,left:room};_allocCache.set(D,{P,L,G,r});return r;
};
// The purchase(s) a delivery was paid from, for the lists: the purchase itself, or
// a stand-in {supplier:"BOVAS + SHARFA FILLING STATION", parts} when it spans several.
const paidFromP=(d,purchases,deliveries,stock)=>{const ps=allocateDeliveries({purchases,deliveries,...(stock||{})}).parts[d.id]||[];
  const ids=ps.length?ps.map(x=>x.purchaseId):(d.purchaseId?[d.purchaseId]:[]);const pp=ids.map(id=>(purchases||[]).find(p=>p.id===id)).filter(Boolean);
  if(pp.length<2)return pp[0]||null;return{...pp[0],supplier:[...new Set(pp.map(p=>p.supplier))].join(" + "),parts:ps};};
// Each purchase's litres: received - delivered - accepted losses = left on the
// books. A shortfall found by the LATEST main-tank count and the LATEST tanker
// check is pinned to the OLDEST main-tank purchases still holding diesel on the
// books (the ones being drawn on): those litres can never be delivered, so
// "deliverable" = left - missing, and the Distribute auto-pick skips them.
const purchaseStock=({purchases,deliveries,losses,ledger})=>{
  const del={},lost={};
  Object.assign(del,allocateDeliveries({purchases,deliveries,losses,ledger}).byPurchase);   // diesel-tanker deliveries: first in, first out
  (losses||[]).forEach(l=>{if(l.purchaseId)lost[l.purchaseId]=(lost[l.purchaseId]||0)+(l.litres||0);});
  const byId={};
  (purchases||[]).forEach(p=>{const left=(p.litresReceived??p.litres)-(del[p.id]||0)-(lost[p.id]||0);byId[p.id]={left,lossAccepted:lost[p.id]||0,missing:0,deliverable:left};});
  let miss=Math.max(0,-((ledger&&ledger.netVar)||0));   // main tank + tanker together
  const missingTotal=miss;
  const fifo=(purchases||[]).filter(p=>p.destination!=="direct"&&p.supplier!=="STOCK RECONCILIATION"&&byId[p.id].left>0)
    .sort((a,b)=>(a.date||"").localeCompare(b.date||"")||String(a.createdAt||"").localeCompare(String(b.createdAt||"")));
  for(const p of fifo){if(miss<=0)break;const t=Math.min(miss,byId[p.id].left);byId[p.id].missing=Math.round(t);byId[p.id].deliverable=byId[p.id].left-t;miss-=t;}
  return{byId,missingTotal:Math.round(missingTotal),unpinned:Math.round(miss)};
};
// One day's stock for every store, from the readings staff already enter:
// opening (each tank's previous level) + received (accepted deliveries)
// - moved out of the store (to vehicles etc.; gen -> oven stays inside)
// - used = closing. "Should have used" = hours run x baseline (generators).
// A tank with no reading that day is carried at its last level.
const storeStockDay=({readings,transfers,distributions,generators,baselines,stores,date})=>{
  const bl={};(baselines||[]).forEach(b=>{bl[b.generator_id]=Number(b.avg_litres_per_hour)||null;});
  const K=tankKeyFn(generators);   // a store's generators share one tank
  const byT={};(readings||[]).forEach(r=>{const k=r.tank||K(r.generatorId,r.storeLoc);(byT[k]=byT[k]||[]).push(r);});
  Object.values(byT).forEach(a=>a.sort((x,y)=>x.date.localeCompare(y.date)||String(x.createdAt||"").localeCompare(String(y.createdAt||""))));
  return(stores||[]).map(st=>{
    const tanks=[...new Set((generators||[]).filter(g=>g.loc===st).map(g=>K(g.id,st)))];
    const row={store:st,assets:tanks.length,logged:0,opening:0,received:0,movedOut:0,used:0,closing:0,expected:0,sent:0,since:null,noOpening:false,known:false,estimated:false};
    tanks.forEach(k=>{
      const arr=byT[k]||[];
      const rs=arr.filter(x=>x.date===date);
      const prev=[...arr].reverse().find(x=>x.date<date);
      const prevLevel=prev?(prev.levelEst??prev.dieselLevelActual):null;   // typed level, or the carried estimate
      if(rs.length){row.logged++;const last=rs[rs.length-1];
        if(prevLevel!=null){row.known=true;row.opening+=prevLevel;if(nextDayStr(prev.date)<date&&(!row.since||prev.date<row.since))row.since=prev.date;}else row.noOpening=true;
        if(last.dieselLevelActual==null)row.estimated=true;
        row.closing+=last.levelEst??last.dieselLevelActual??0;
        rs.forEach(r=>{row.received+=r.dieselAdded||0;row.used+=r.usedL||0;
          const pg=[...arr].reverse().find(x=>x.generatorId===r.generatorId&&x.date<date);   // the generator's own hour meter
          const gap=pg?daysFromTo(pg.date,date).length-1:1;
          if(k.startsWith("gens:")&&!r.meterKh&&bl[r.generatorId]&&r.hoursRun>0&&r.hoursRun<=48*gap)row.expected+=r.hoursRun*bl[r.generatorId];});
      }else if(prevLevel!=null){row.known=true;row.opening+=prevLevel;row.closing+=prevLevel;}
    });
    const tset=new Set(tanks);
    const from=row.since?nextDayStr(row.since):date;
    (transfers||[]).forEach(t=>{if(tset.has(K(t.sourceGenId,t.storeLoc))&&t.destType!=="oven"&&t.date>=from&&t.date<=date)row.movedOut+=t.litres||0;});
    (distributions||[]).forEach(d=>{if(d.storeLoc===st&&d.date>=from&&d.date<=date)row.sent+=d.litres||0;});
    (transfers||[]).forEach(t=>{if(isIncoming(t,st)&&t.date>=from&&t.date<=date)row.sent+=t.litres||0;});   // from another store
    row.used=Math.round(row.used);row.expected=Math.round(row.expected);
    row.over=row.expected>0?row.used-row.expected:null;
    return row;
  }).filter(r=>r.assets>0);
};
// A CSV that Excel opens cleanly: UTF-8 BOM (so non-ASCII text survives),
// cells quoted when they hold a comma, quote or line break.
const downloadCsv=(filename,headers,rows)=>{
  const q=v=>{if(v==null)return"";const t=String(v);return/[",\r\n]/.test(t)?'"'+t.replace(/"/g,'""')+'"':t;};
  const csv="\uFEFF"+[headers,...rows].map(r=>r.map(q).join(",")).join("\r\n");
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));a.download=filename;document.body.appendChild(a);a.click();a.remove();
};
// COOKING GAS (2026-10-12). Gas cannot be measured until a cylinder runs out,
// so each cylinder is tracked bought -> fixed (in use) -> finished, and a
// store's usual burn is learned from its finished cylinders: kg per day =
// kg / days it lasted (fixed to finished; a same-day finish counts as 1 day).
// A cylinder that ran out in under 70% of the usual days is flagged.
const gasDays=c=>(c.fixedDate&&c.finishedDate)?Math.max(1,daysFromTo(c.fixedDate,c.finishedDate).length-1):null;
const gasUsualRate=cyls=>{const r=(cyls||[]).filter(c=>gasDays(c)).map(c=>c.kg/gasDays(c)).sort((a,b)=>a-b);if(r.length<2)return null;const m=Math.floor(r.length/2);return r.length%2?r[m]:(r[m-1]+r[m])/2;};
const GAS_FAST=0.7;
const gasCheck=(c,usual)=>{const d=gasDays(c);if(!d||!usual)return null;const expected=c.kg/usual;return{fast:d<GAS_FAST*expected,expected:Math.max(1,Math.round(expected)),days:d};};
// cylinders that ran out fast, per store, since a date (for the Dashboard)
const gasFastSince=(cyls,since)=>{const by={};(cyls||[]).forEach(c=>{(by[c.storeLoc]=by[c.storeLoc]||[]).push(c);});const out=[];
  Object.entries(by).forEach(([st,arr])=>{const u=gasUsualRate(arr);arr.forEach(c=>{if(c.finishedDate&&c.finishedDate>=since){const k=gasCheck(c,u);if(k&&k.fast)out.push({store:st,days:k.days,expected:k.expected,date:c.finishedDate,kg:c.kg});}});});
  return out.sort((a,b)=>b.date.localeCompare(a.date));};
// MAIN OFFICE GAS STOCK CARD, per cylinder size (Makinde, 2026-10-20): like an
// inventory system, each day's OPENING is the previous day's closing; + bought
// - sent to stores = closing. The opening stock (a gas_purchases row with
// supplier OPENING STOCK, entered once) is part of the opening of its day. A
// COUNT (gas_stock_counts) is the full cylinders found at the main office when
// checked, after that day's sends: it becomes the day's CLOSING, the difference
// from the books is that day's variance, and the next day opens from the count.
// `unexplained` adds the variances up per size since the start.
const GAS_OPENING="OPENING STOCK";
const gasLedger=({purchases,cylinders,counts,today})=>{
  const kgOf=x=>Number(x)||0;
  const P=purchases||[],S=(cylinders||[]).filter(c=>c.purchaseId),C=counts||[];
  const dates=[...P.map(p=>p.date),...S.map(c=>c.purchaseDate),...C.map(c=>c.date)].filter(Boolean).sort();
  if(!dates.length)return{start:null,sizes:[],days:[],now:{},unexplained:{},counts:[]};
  const start=dates[0];
  const sizes=[...new Set([...P.map(p=>kgOf(p.kgEach)),...S.map(c=>kgOf(c.kg)),...C.map(c=>kgOf(c.kgEach))])].filter(k=>k>0).sort((a,b)=>b-a);
  const add=(m,d,k,n)=>{const key=d+"|"+k;m[key]=(m[key]||0)+n;};
  const opening={},bought={},sent={},cnt={};
  P.forEach(p=>add(p.supplier===GAS_OPENING?opening:bought,p.date,kgOf(p.kgEach),p.cylinders||0));
  S.forEach(c=>add(sent,c.purchaseDate,kgOf(c.kg),1));
  C.forEach(c=>{cnt[c.date+"|"+kgOf(c.kgEach)]=c;});
  const bal={},unexplained={};sizes.forEach(k=>{bal[k]=0;unexplained[k]=0;});
  const days=[],countList=[];
  for(const d of daysFromTo(start,today>start?today:start)){
    const row={date:d,by:{}};
    sizes.forEach(k=>{const key=d+"|"+k;const os=opening[key]||0;const o=bal[k]+os,b=bought[key]||0,sn=sent[key]||0,books=o+b-sn;
      const r={open:o,openingStock:os,bought:b,sent:sn,books,close:books};
      const c=cnt[key];if(c){r.count=c;r.counted=c.cylinders;r.diff=c.cylinders-books;r.close=c.cylinders;unexplained[k]+=r.diff;countList.push({date:d,kg:k,counted:c.cylinders,books,diff:r.diff});}
      bal[k]=r.close;row.by[k]=r;});
    days.push(row);}
  return{start,sizes,days,now:{...bal},unexplained,counts:countList};
};
// Diesel usage per store over [from,to]. "Used" is usedL (withTankUsed) -- the
// same figure the Diesel Cost tab and the readings table use, so every screen
// agrees. "Received" is admin deliveries (as on Store Comparison). Transfers
// out stay SEPARATE: diesel moved into a vehicle left the store but was not
// burned there. Buckets by day, week or month so a long range stays readable.
// Weeks are computed in UTC: a local-midnight Date run through toISOString()
// lands on the previous day in Nigeria (UTC+1).
const dieselUsage=({readings,distributions,transfers,stores,from,to})=>{
  const want=s=>!stores||stores.length===0||stores.includes(s);
  const inR=d=>!!d&&d>=from&&d<=to;
  const span=Math.round((new Date(to+"T00:00:00Z")-new Date(from+"T00:00:00Z"))/864e5)+1;
  const unit=span<=45?"day":span<=200?"week":"month";
  const bucketOf=d=>{if(unit==="day")return d;if(unit==="month")return d.slice(0,7);const t=new Date(d+"T00:00:00Z");t.setUTCDate(t.getUTCDate()-((t.getUTCDay()+6)%7));return t.toISOString().slice(0,10);};
  const labelOf=k=>unit==="month"?MON3[+k.slice(5,7)-1]+" "+k.slice(2,4):(unit==="week"?"w/c ":"")+(+k.slice(8,10))+" "+MON3[+k.slice(5,7)-1];
  const by={},bk={},excluded=[];
  const row=s=>by[s]=by[s]||{store:s,used:0,received:0,transferred:0,days:new Set(),flags:0};
  (readings||[]).forEach(r=>{if(!inR(r.date)||!want(r.storeLoc))return;
    const L=r.usedL||0;const s=row(r.storeLoc);s.days.add(r.date);
    if(L>IMPLAUSIBLE_READING_L){excluded.push(r);return;}
    s.used+=L;if(r.discrepancyFlag)s.flags++;
    const k=bucketOf(r.date);const b=bk[k]=bk[k]||{key:k,total:0};b.total+=L;b[r.storeLoc]=(b[r.storeLoc]||0)+L;});
  (distributions||[]).forEach(d=>{if(inR(d.date)&&want(d.storeLoc))row(d.storeLoc).received+=d.litres||0;});
  (transfers||[]).forEach(t=>{if(inR(t.date)&&want(t.storeLoc))row(t.storeLoc).transferred+=t.litres||0;});
  const rows=Object.values(by).map(s=>({...s,days:s.days.size})).sort((a,b)=>b.used-a.used);
  const series=Object.values(bk).sort((a,b)=>a.key.localeCompare(b.key)).map(b=>({...b,label:labelOf(b.key)}));
  const total=rows.reduce((t,s)=>({used:t.used+s.used,received:t.received+s.received,transferred:t.transferred+s.transferred}),{used:0,received:0,transferred:0});
  return{rows,series,unit,span,excluded,total};
};
const DEFAULT_VEHICLE_GROUPS=["Operations","Executive","Senior Managers"];
const mergeVehicleGroups=(settings,vehicles)=>{
  const stored=Array.isArray(settings?.vehicle_groups)?settings.vehicle_groups:DEFAULT_VEHICLE_GROUPS;
  const used=(vehicles||[]).map(v=>v.group).filter(Boolean);
  return [...new Set([...stored,...used].map(g=>String(g).trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
};
const fmt=v=>"\u20A6"+Number(v).toLocaleString();
const th={padding:"10px 14px",textAlign:"left",fontSize:11,fontWeight:600,color:"#6F6F6F",textTransform:"uppercase"};
const tc={padding:"11px 14px",borderBottom:"1px solid #F4F4F4",fontSize:13};
const inp={width:"100%",padding:"9px 12px",borderRadius:8,border:"1.5px solid #E0E0E0",fontSize:13,fontFamily:"inherit",outline:"none",boxSizing:"border-box"};

function Badge({label}){const m={Active:"#24A148",Completed:"#24A148","On Duty":"#24A148","In Shop":"#F1C21B","In Maintenance":"#F1C21B",Open:"#F1C21B","In Progress":P,Standby:"#8A3FFC","Off Duty":"#8D8D8D","Out of Service":"#DA1E28",Critical:"#DA1E28",High:"#FF832B",Medium:"#F1C21B",Low:"#8D8D8D"};const c=m[label]||"#8D8D8D";return(<span style={{display:"inline-flex",alignItems:"center",gap:4,padding:"3px 10px",borderRadius:20,background:c+"18",color:c,fontSize:11,fontWeight:600}}><span style={{width:6,height:6,borderRadius:"50%",background:c}}/>{label}</span>);}

function Kpi({icon:Icon,label,value,sub,accent,onClick,delta,deltaGoodWhenDown}){
  // delta: % change vs previous period. deltaGoodWhenDown=true means a decrease is "good" (e.g. costs).
  const deltaEl=(delta!=null&&isFinite(delta))?(()=>{const up=delta>0;const good=deltaGoodWhenDown?!up:up;return(<span style={{fontSize:11,fontWeight:700,color:good?"#24A148":"#DA1E28",marginLeft:6}}>{up?"▲":"▼"}{Math.abs(delta).toFixed(0)}%</span>);})():null;
  return(<div onClick={onClick} style={{background:"#fff",borderRadius:14,padding:"18px 20px",border:"1px solid #E8ECF1",cursor:onClick?"pointer":"default"}}><div style={{width:36,height:36,borderRadius:9,background:accent||"#D0E2FF",display:"flex",alignItems:"center",justifyContent:"center",marginBottom:8}}><Icon size={17} color={accent?"#fff":P}/></div><div style={{fontSize:22,fontWeight:700}}>{value}{deltaEl}</div><div style={{fontSize:12,color:"#6F6F6F",marginTop:2}}>{label}</div>{sub&&<div style={{fontSize:11,color:"#8D8D8D",marginTop:1}}>{sub}</div>}</div>);}

function Modal({title,onClose,children}){const isMob=window.innerWidth<768;return(<div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.4)",display:"flex",alignItems:isMob?"flex-end":"center",justifyContent:"center",zIndex:1000}} onClick={onClose}><div style={{background:"#fff",borderRadius:isMob?"16px 16px 0 0":16,width:isMob?"100%":520,maxHeight:isMob?"92vh":"85vh",overflow:"auto",boxShadow:isMob?"0 -10px 40px rgba(0,0,0,0.2)":"0 20px 60px rgba(0,0,0,0.2)"}} onClick={e=>e.stopPropagation()}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"18px 22px",borderBottom:"1px solid #E8ECF1"}}><h3 style={{fontSize:16,fontWeight:700,margin:0}}>{title}</h3><button onClick={onClose} style={{background:"none",border:"none",cursor:"pointer",padding:4}}><X size={18} color="#8D8D8D"/></button></div><div style={{padding:"20px 22px"}}>{children}</div></div></div>);}

function Field({label,children}){return(<div style={{marginBottom:14}}><label style={{display:"block",fontSize:12,fontWeight:600,color:"#525252",marginBottom:4}}>{label}</label>{children}</div>);}
// Attachments. The `documents` bucket is PRIVATE, so the database stores the
// object PATH and a fresh 1-hour signed URL is minted each time someone opens
// a file -- a stored public URL would expose an invoice or a vehicle
// registration to anyone who ever saw the link. Requires
// supabase/migrations/20260922_document_uploads.sql; until that is run the
// pages hide these controls entirely rather than fail on save.
// Upload a meter / NEPA / tank photo. Returns {url, error} and NEVER swallows
// the failure. For as long as this code has existed every upload failed (the
// meter-photos bucket did not exist in the project) and the old code stored ""
// silently, so all 2,483 readings with a photo field kept nothing and no one
// found out. Callers show the reason and ask whether to save without the photo:
// broken storage must not block the day log, but it must not be invisible.
const uploadMeterPhoto=async(file,folder,keyPart)=>{
  if(!file)return{url:"",error:null};
  const ext=(String(file.name||"").split(".").pop()||"jpg").toLowerCase();
  const key=String(keyPart||"photo").replace(/[^a-zA-Z0-9._-]/g,"_");
  const path=folder+"/"+key+"-"+Date.now()+"."+ext;
  try{
    const{data,error}=await supabase.storage.from("meter-photos").upload(path,file,{contentType:file.type||undefined});
    if(error||!data){console.error("meter photo upload failed:",error);return{url:"",error:(error&&error.message)||"the upload was rejected"};}
    const{data:urlData}=supabase.storage.from("meter-photos").getPublicUrl(path);
    if(!urlData||!urlData.publicUrl)return{url:"",error:"it uploaded, but no public URL came back"};
    return{url:urlData.publicUrl,error:null};
  }catch(e){console.error("meter photo upload threw:",e);return{url:"",error:(e&&e.message)?e.message:String(e)};}
};
const confirmWithoutPhoto=(what,why)=>confirm("The "+what+" could not be uploaded.\n\n"+why+"\n\nSave the entry anyway, without the photo?");
// Shrink a camera photo before upload. A phone shot is 3-6 MB; a receipt stays
// perfectly readable at 1600px / JPEG 0.8, which is usually ~300 KB -- a real
// saving on mobile data and in storage. Rules: images only (a PDF passes
// through untouched), skip anything already small, keep the original if the
// "compressed" version somehow comes out bigger, and fall back to the original
// whenever the browser cannot decode the file (HEIC on most desktops) rather
// than failing the upload. imageOrientation:"from-image" applies the EXIF
// rotation, without which a portrait phone photo lands on its side.
const MAX_IMAGE_EDGE=1600,IMAGE_QUALITY=0.8,COMPRESS_ABOVE=400*1024;
const shrinkImage=async(file)=>{
  if(!file||!file.type||file.type.indexOf("image/")!==0)return file;
  if(file.size<=COMPRESS_ABOVE)return file;
  try{
    const bmp=await createImageBitmap(file,{imageOrientation:"from-image"});
    const scale=Math.min(1,MAX_IMAGE_EDGE/Math.max(bmp.width,bmp.height));
    const w=Math.max(1,Math.round(bmp.width*scale)),h=Math.max(1,Math.round(bmp.height*scale));
    const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,w,h);ctx.drawImage(bmp,0,0,w,h);
    if(bmp.close)bmp.close();
    const blob=await new Promise(res=>canvas.toBlob(res,"image/jpeg",IMAGE_QUALITY));
    if(!blob||blob.size>=file.size)return file;
    const dot=file.name.lastIndexOf(".");
    const base=(dot>0?file.name.slice(0,dot):file.name)||"photo";
    return new File([blob],base+".jpg",{type:"image/jpeg",lastModified:Date.now()});
  }catch(e){console.warn("image compression skipped, uploading the original:",e);return file;}
};
const DOC_BUCKET="documents";
const openDoc=async(path)=>{if(!path)return;const{data,error}=await supabase.storage.from(DOC_BUCKET).createSignedUrl(path,3600);if(error||!data){alert("Could not open that file: "+((error&&error.message)||"unknown error"));return;}window.open(data.signedUrl,"_blank","noopener");};
function DocLink({path,title}){if(!path)return <span style={{color:"#C6C6C6"}}>-</span>;return <button type="button" title={title||"View attachment"} onClick={()=>openDoc(path)} style={{display:"inline-flex",alignItems:"center",gap:4,background:"none",border:"none",color:P,cursor:"pointer",padding:0,fontSize:12,fontWeight:600}}><Paperclip size={13}/>View</button>;}
function DocUpload({folder,value,onChange,accept}){
  const [busy,setBusy]=useState(false);const [err,setErr]=useState("");
  const shown=value?value.split("/").pop().replace(/^[0-9]+-/,""):"";
  const btn={display:"flex",alignItems:"center",justifyContent:"center",gap:7,flex:1,minWidth:128,padding:"10px 12px",border:"1.5px dashed #C6C6C6",borderRadius:8,cursor:busy?"wait":"pointer",color:"#525252",fontSize:12,fontWeight:600};
  const pick=async(e)=>{const raw=e.target.files&&e.target.files[0];e.target.value="";if(!raw)return;
    setBusy(true);setErr("");
    const file=await shrinkImage(raw);
    if(file.size>10*1024*1024){setBusy(false);setErr("That file is "+(file.size/1048576).toFixed(1)+" MB even after compression. The limit is 10 MB.");return;}
    const path=folder+"/"+Date.now()+"-"+file.name.replace(/[^a-zA-Z0-9._-]/g,"_");
    const{error}=await supabase.storage.from(DOC_BUCKET).upload(path,file,{contentType:file.type||undefined});
    setBusy(false);
    if(error){setErr(error.message||"Upload failed");return;}
    if(file!==raw)console.log("receipt compressed:",Math.round(raw.size/1024)+" KB ->",Math.round(file.size/1024)+" KB");
    onChange(path);};
  // Detach only -- do NOT delete the stored object. Removing or retaking and
  // then cancelling the form would otherwise leave the saved record pointing
  // at a file that no longer exists. Unreferenced files just sit in the
  // private bucket; a sweep can clean them up later.
  const drop=()=>{if(!confirm("Remove this attachment from the record?"))return;onChange("");setErr("");};
  return(<div>{value?(<div style={{display:"flex",alignItems:"center",gap:8,padding:"8px 12px",background:"#F4F4F4",borderRadius:8}}><Paperclip size={14} color="#525252"/><span style={{flex:1,fontSize:12,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{shown}</span><button type="button" onClick={()=>openDoc(value)} style={{background:"none",border:"none",color:P,fontSize:12,fontWeight:600,cursor:"pointer"}}>View</button><label style={{color:P,fontSize:12,fontWeight:600,cursor:busy?"wait":"pointer"}}>{busy?"...":"Retake"}<input type="file" accept="image/*" capture="environment" onChange={pick} disabled={busy} style={{display:"none"}}/></label><button type="button" onClick={drop} style={{background:"none",border:"none",color:"#DA1E28",fontSize:12,fontWeight:600,cursor:"pointer"}}>Remove</button></div>):(<div style={{display:"flex",gap:8,flexWrap:"wrap"}}><label style={btn}><Camera size={14}/>{busy?"Uploading...":"Take photo"}<input type="file" accept="image/*" capture="environment" onChange={pick} disabled={busy} style={{display:"none"}}/></label><label style={btn}><Upload size={14}/>{busy?"Uploading...":"Choose file"}<input type="file" accept={accept||"image/*,application/pdf"} onChange={pick} disabled={busy} style={{display:"none"}}/></label></div>)}{err&&<div style={{fontSize:11,color:"#DA1E28",marginTop:5}}>{err}</div>}</div>);}

// Imprest approval order (Settings, Super Admin only). Saved in imprest_config; a
// voucher keeps the order it was submitted with, so a change applies to new submissions.
function ImprestChainPanel({chain,setChain}){
  const [list,setList]=useState(chain||IMP_DEFAULT_CHAIN);const [busy,setBusy]=useState(false);const [msg,setMsg]=useState("");
  useEffect(()=>{setList(chain||IMP_DEFAULT_CHAIN);},[chain]);
  const move=(i,d)=>{const l=[...list];const j=i+d;if(j<0||j>=l.length)return;[l[i],l[j]]=[l[j],l[i]];setList(l);};
  const left=IMP_STEP_ROLES.filter(r=>!list.includes(r));
  const changed=JSON.stringify(list)!==JSON.stringify(chain);
  const save=async()=>{if(!list.length){setMsg("Keep at least one step.");return;}setBusy(true);setMsg("");
    try{const row=await db.setImprestChain(list);setChain(row.chain);setMsg("Saved. New submissions follow this order.");}catch(e){setMsg(e.message||String(e));}setBusy(false);};
  const sb={background:"none",border:"1px solid #E0E0E0",borderRadius:6,cursor:"pointer",padding:"2px 8px",fontSize:12};
  return(<div style={{maxWidth:520}}><h3 style={{fontSize:15,fontWeight:700,marginBottom:6}}>Imprest approval order</h3>
    <div style={{fontSize:12,color:"#525252",marginBottom:12}}>Each imprest voucher and cash request is approved by these roles, in this order. HQ Accounts does not approve: it gives and posts the cash once a request is approved. Vouchers and requests already in approval keep the order they were sent with. The Super Admin can act at any step.</div>
    <div style={{background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",padding:14}}>
      {list.map((r,i)=>(<div key={r} style={{display:"flex",alignItems:"center",gap:8,padding:"8px 0",borderBottom:"1px solid #F4F4F4"}}>
        <b style={{width:22,color:"#8D8D8D"}}>{i+1}.</b><span style={{flex:1,fontWeight:600}}>{r}</span>
        <button onClick={()=>move(i,-1)} disabled={i===0} style={{...sb,opacity:i===0?0.4:1}}>↑</button><button onClick={()=>move(i,1)} disabled={i===list.length-1} style={{...sb,opacity:i===list.length-1?0.4:1}}>↓</button>
        <button onClick={()=>setList(list.filter(x=>x!==r))} disabled={list.length===1} style={{...sb,color:"#DA1E28",opacity:list.length===1?0.4:1}}>Remove</button></div>))}
      {left.length>0&&<div style={{display:"flex",gap:8,alignItems:"center",marginTop:10}}><span style={{fontSize:12,color:"#525252"}}>Add a step:</span>{left.map(r=>(<button key={r} onClick={()=>setList([...list,r])} style={sb}>+ {r}</button>))}</div>}
      {msg&&<div style={{fontSize:12,marginTop:10,color:/^Saved/.test(msg)?"#24A148":"#DA1E28"}}>{msg}</div>}
      <div style={{display:"flex",gap:8,marginTop:12}}><button disabled={busy||!changed} onClick={save} style={{padding:"8px 16px",borderRadius:9,border:"none",background:P,color:"#fff",fontSize:12,fontWeight:600,cursor:"pointer",opacity:busy||!changed?0.5:1}}>Save order</button>
        {changed&&<button onClick={()=>setList(chain)} style={{padding:"8px 16px",borderRadius:9,border:"1.5px solid #E0E0E0",background:"#fff",color:"#525252",fontSize:12,fontWeight:600,cursor:"pointer"}}>Undo</button>}</div>
    </div></div>);
}

// Settings -> Zoho Books (Super Admin): which Zoho Books accounts the fleet imprest journals use.
// Saved in app_settings 'zoho_imprest'; api/imprest-zoho.js reads it (the lists come live from Zoho).
function ZohoImprestPanel({appSettings,saveSetting}){
  const cur=(appSettings&&appSettings.zoho_imprest)||{};
  const [lists,setLists]=useState(null);const [err,setErr]=useState("");const [ok,setOk]=useState("");
  const [f,setF]=useState({petty:cur.petty_cash_id||"",oper:cur.operational_id||"",loc:cur.location_id||""});
  useEffect(()=>{let live=true;impZohoCall("GET",null,"?list=1").then(j=>{if(!live)return;setLists(j);
    setF(x=>({petty:x.petty||(j.accounts.find(a=>/petty/i.test(a.name)&&/admin/i.test(a.name))||{}).id||"",oper:x.oper||(j.accounts.find(a=>/operational\s*imprest/i.test(a.name))||{}).id||"",loc:x.loc}));})
    .catch(e=>{if(live)setErr(e.message);});return()=>{live=false;};},[]);
  const accs=lists?[...lists.accounts].sort((a,b)=>a.name.localeCompare(b.name)):[];
  const likely=accs.filter(a=>/imprest|petty/i.test(a.name));
  const opts=<>{likely.length>0&&<optgroup label="Imprest / petty cash accounts">{likely.map(a=>(<option key={"l"+a.id} value={a.id}>{a.name}</option>))}</optgroup>}<optgroup label="All accounts">{accs.map(a=>(<option key={a.id} value={a.id}>{a.name}{a.type?" ("+a.type.replace(/_/g," ")+")":""}</option>))}</optgroup></>;
  const name=id=>(accs.find(a=>a.id===id)||{}).name||"";
  const save=async()=>{setOk("");if(!f.petty||!f.oper){setErr("Choose both accounts.");return;}if(f.petty===f.oper){setErr("Choose two different accounts.");return;}setErr("");
    const loc=(lists.locations||[]).find(l=>l.id===f.loc);
    await saveSetting("zoho_imprest",{petty_cash_id:f.petty,petty_cash_name:name(f.petty),operational_id:f.oper,operational_name:name(f.oper),location_id:loc?loc.id:null,location_name:loc?loc.name:null});
    setOk("Saved. New journals use these accounts.");};
  return(<div style={{maxWidth:620}}><h3 style={{fontSize:15,fontWeight:700,marginBottom:6}}>Zoho Books - fleet imprest</h3>
    <div style={{fontSize:12,color:"#525252",marginBottom:12}}>HQ Accounts sends the fleet imprest to Zoho Books from the Imprest page. <b>Journal 1</b>, each time cash is given: Dr Petty cash imprest admin / Cr Operational imprest. <b>Journal 2</b>, when a week is approved: Dr each line's expense account / Cr Petty cash imprest admin. Choose the Zoho accounts once here.</div>
    <div style={{background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",padding:14}}>
      {cur.petty_cash_name&&<div style={{fontSize:12,marginBottom:10}}>In use: <b>{cur.petty_cash_name}</b> and <b>{cur.operational_name}</b>{cur.location_name?", location "+cur.location_name:""}.</div>}
      {!lists&&!err&&<div style={{fontSize:12,color:"#8D8D8D"}}>Loading Zoho's accounts…</div>}
      {lists&&<>
        <Field label="Petty cash imprest admin (Dr when cash is given, Cr when it is spent)"><select style={inp} value={f.petty} onChange={e=>setF({...f,petty:e.target.value})}><option value="">- choose -</option>{opts}</select></Field>
        <Field label="Operational imprest (Cr when cash is given)"><select style={inp} value={f.oper} onChange={e=>setF({...f,oper:e.target.value})}><option value="">- choose -</option>{opts}</select></Field>
        <Field label="Location (optional)"><select style={inp} value={f.loc} onChange={e=>setF({...f,loc:e.target.value})}><option value="">No location</option>{(lists.locations||[]).map(l=>(<option key={l.id} value={l.id}>{l.name}</option>))}</select></Field>
        <button onClick={save} style={{padding:"8px 16px",borderRadius:9,border:"none",background:P,color:"#fff",fontSize:12,fontWeight:600,cursor:"pointer"}}>Save</button></>}
      {err&&<div style={{fontSize:12,color:"#DA1E28",marginTop:8}}>{err}</div>}
      {ok&&<div style={{fontSize:12,color:"#24A148",marginTop:8}}>{ok}</div>}
    </div></div>);
}

// Change history (Settings, Super Admin only). Reads public.audit_log, which the
// database fills from triggers on every stock-related insert/edit/delete -- the
// app cannot skip or alter it. Shows who, when, and before -> after.
const AUDIT_TABLES={diesel_purchases:"Purchases",diesel_distributions:"Deliveries",diesel_readings:"Readings",diesel_transfers:"Transfers",generator_baselines:"Baselines",profiles:"Users & roles",app_settings:"Settings",diesel_locks:"Date locks",power_periods:"Power on/off",gas_cylinders:"Cooking gas",gas_purchases:"Gas purchases",auth_users:"Passwords",gas_stock_counts:"Gas stock counts",diesel_stock_checks:"Main tank / diesel tanker checks",tanker_loads:"Diesel tanker loading",diesel_losses:"Accepted losses",imprest_vouchers:"Imprest",imprest_config:"Imprest approval order",imprest_cash:"Imprest cash",imprest_requests:"Imprest cash requests",meter_changes:"Hour meter changes"};
const AUDIT_FIELDS={on_at:"power on",off_at:"power off",old_reading:"old meter",new_reading:"new meter",reason:"reason",litres:"litres",litres_received:"received",price_per_litre:"price/L",supplier:"supplier",date:"date",store_location:"store",received_confirmed:"accepted",received_date:"accepted on",diesel_level_actual:"tank level",diesel_added:"added",consumption_litres:"used",discrepancy_litres:"discrepancy",discrepancy_flag:"flagged",gen_hours_opening:"meter open",gen_hours_closing:"meter close",avg_litres_per_hour:"baseline L/hr",role:"role",name:"name",email:"email",value:"value",notes:"notes",purchase_id:"from purchase",batches_produced:"batches",dest_label:"to",from_date:"from",to_date:"to"};
const AUDIT_HIDE=new Set(["history","purchase_id","updated_at","created_at","last_calculated","hours_run","consumption_rate","diesel_level_theoretical","ai_readings","ai_confidence","received_by","avatar"]);
const auditVal=v=>v===null||v===undefined||v===""?"-":typeof v==="boolean"?(v?"yes":"no"):typeof v==="number"?v.toLocaleString():typeof v==="object"?JSON.stringify(v).slice(0,60):String(v).length>60?String(v).slice(0,57)+"...":String(v);
const auditWhat=(t,d)=>{if(!d)return"";const L=d.litres!=null?" - "+Number(d.litres).toLocaleString()+" L":"";
  if(t==="diesel_purchases")return(d.supplier||"?")+" "+(d.date||"")+L;
  if(t==="diesel_distributions"||t==="diesel_transfers")return(d.store_location||"?")+" "+(d.date||"")+L;
  if(t==="diesel_readings")return(d.store_location||"?")+" "+(d.date||"");
  if(t==="generator_baselines")return"generator "+(d.generator_id||"?");
  if(t==="meter_changes")return"Hour meter from "+(d.date||"")+": "+(d.old_reading!=null?Number(d.old_reading).toLocaleString():"?")+" to "+(d.new_reading!=null?Number(d.new_reading).toLocaleString():"?")+(d.reason?" - "+d.reason:"");
  if(t==="profiles")return(d.name||"?")+(d.email?" ("+d.email+")":"");
  if(t==="app_settings")return d.key||"";
  if(t==="diesel_stock_checks")return(d.tank==="tanker"?"Diesel tanker":"Main tank")+" "+(d.date||"")+L;
  if(t==="diesel_losses")return"Loss accepted "+(d.date||"")+L+" ("+(d.location==="tanker"?"tanker":"main tank")+"): "+(d.reason||"");
  if(t==="tanker_loads")return(d.kind==="return"?"Poured back into main tank ":"Loaded into diesel tanker ")+(d.date||"")+L;
  if(t==="gas_cylinders")return(d.store_location||"?")+" "+(d.kg?d.kg+" kg ":"")+(d.purchase_id?"sent ":"bought ")+(d.purchase_date||"")+(d.received_confirmed===false?" (not accepted yet)":"")+(d.finished_date?", finished "+d.finished_date:d.fixed_date?", fixed "+d.fixed_date:"");
  if(t==="imprest_vouchers")return(d.kind==="midweek"?"Mid-week imprest "+(d.title||""):"Weekly imprest")+" week of "+(d.week_start||"")+" - "+(d.status||"")+(d.retired?" (retired)":"");
  if(t==="imprest_cash")return"Imprest cash for the week of "+(d.week_start||"")+": "+(d.amount!=null?Number(d.amount).toLocaleString():"?")+(d.kind==="extra"?" (extra)":"")+(d.note?" - "+d.note:"");
  if(t==="imprest_config")return"Imprest approval order: "+(Array.isArray(d.chain)?d.chain.join(" -> "):"");
  if(t==="imprest_requests")return"Cash request for the week of "+(d.week_start||"")+": "+(d.amount!=null?Number(d.amount).toLocaleString():"?")+(d.kind==="extra"?" (extra)":"")+" - "+(d.status||"")+(d.approved_amount!=null?", approved "+Number(d.approved_amount).toLocaleString():"");
  if(t==="gas_stock_counts")return"Main office gas count "+(d.date||"")+": "+(d.cylinders??"?")+" x "+(d.kg_each||"?")+" kg";
  if(t==="auth_users")return(d.name||"?")+(d.email?" ("+d.email+")":"")+" - password set";
  if(t==="gas_purchases")return"Gas from "+(d.supplier||"?")+" "+(d.date||"")+" - "+(d.cylinders||"?")+" x "+(d.kg_each||"?")+" kg";
  if(t==="power_periods")return(d.store_location||"?")+" "+(d.on_at?new Date(d.on_at).toLocaleString("en-GB",{day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit",timeZone:"Africa/Lagos"}):"")+(d.off_at?" to "+fmtClock(d.off_at):" (still on)");
  if(t==="diesel_locks")return(d.store_location||"all stores")+" "+(d.from_date||"")+" to "+(d.to_date||"");
  return d.id||"";};
function ChangeHistoryPanel(){
  const [rows,setRows]=useState([]);const [table,setTable]=useState("");const [q,setQ]=useState("");
  const [loading,setLoading]=useState(true);const [err,setErr]=useState("");const [more,setMore]=useState(true);
  const PAGE=100;
  const load=async(reset)=>{setLoading(true);setErr("");
    try{const got=await db.getAuditLog({from:reset?0:rows.length,limit:PAGE,table:table||null});
      setRows(reset?got:[...rows,...got]);setMore(got.length===PAGE);}
    catch(e){setErr(/does not exist|schema cache/i.test(e.message||"")?"Change history isn't switched on yet. Run supabase/migrations/20261005_change_history.sql in the Supabase SQL editor.":"Could not load the change history: "+e.message);}
    setLoading(false);};
  useEffect(()=>{load(true);},[table]);
  const ql=q.trim().toLowerCase();
  const shown=ql?rows.filter(r=>[r.user_name,r.user_role,auditWhat(r.table_name,r.new_data||r.old_data)].join(" ").toLowerCase().includes(ql)):rows;
  const badge=a=>({INSERT:["Added","#24A148","#DEFBE6"],UPDATE:["Changed","#0043CE","#EDF5FF"],DELETE:["Deleted","#DA1E28","#FFF1F1"]}[a]||[a,"#525252","#F4F4F4"]);
  return(<div>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:10,flexWrap:"wrap",marginBottom:8}}><h3 style={{fontSize:15,fontWeight:700,margin:0}}>Change History</h3>
      <div style={{display:"flex",gap:8,flexWrap:"wrap"}}><select value={table} onChange={e=>setTable(e.target.value)} style={{...inp,width:170,padding:"6px 10px",fontSize:12}}><option value="">Everything</option>{Object.entries(AUDIT_TABLES).map(([k,v])=>(<option key={k} value={k}>{v}</option>))}</select>
      <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search who or what..." style={{...inp,width:200,padding:"6px 10px",fontSize:12}}/></div></div>
    <div style={{fontSize:12,color:"#8D8D8D",marginBottom:12}}>Every addition, change and deletion to purchases, deliveries, readings, transfers, baselines, user roles and diesel settings is recorded by the database itself. Nobody can edit or delete this list.</div>
    {err&&<div style={{padding:"10px 14px",borderRadius:8,background:"#FFF8E1",border:"1px solid #FFE082",color:"#7A4F00",fontSize:12,marginBottom:10}}>{err}</div>}
    {!err&&<div style={{background:"#fff",borderRadius:12,border:"1px solid #E8ECF1",overflow:"hidden"}}>{shown.length===0&&!loading?<div style={{padding:24,textAlign:"center",color:"#8D8D8D",fontSize:13}}>No changes recorded{table||ql?" for this filter":" yet"}.</div>:shown.map(r=>{
      const [lab,fg,bg]=badge(r.action);const d=r.new_data||r.old_data||{};const isAdj=r.table_name==="diesel_purchases"&&d.supplier==="STOCK RECONCILIATION";
      const ch=r.action==="UPDATE"?(r.changed||[]).filter(k=>!AUDIT_HIDE.has(k)):[];
      return(<div key={r.id} style={{padding:"11px 16px",borderBottom:"1px solid #F4F4F4"}}>
        <div style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}><span style={{fontSize:10,fontWeight:700,padding:"2px 8px",borderRadius:4,background:bg,color:fg}}>{lab}</span>
          <span style={{fontSize:12,fontWeight:700}}>{AUDIT_TABLES[r.table_name]||r.table_name}</span>{isAdj&&<span style={{fontSize:9,fontWeight:700,padding:"2px 6px",borderRadius:4,background:"#FFE8D6",color:"#FF832B"}}>RECONCILIATION</span>}
          <span style={{fontSize:12,color:"#393939"}}>{auditWhat(r.table_name,d)}</span>
          <span style={{marginLeft:"auto",fontSize:11,color:"#8D8D8D",whiteSpace:"nowrap"}}>{r.user_role==="backend"?"System / script":(r.user_name||"Unknown")+" ("+r.user_role+")"} - {new Date(r.at).toLocaleString("en-GB",{day:"2-digit",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"})}</span></div>
        {ch.length>0&&<div style={{marginTop:5,display:"flex",flexWrap:"wrap",gap:"4px 14px",fontSize:12,color:"#525252"}}>{ch.map(k=>(<span key={k}><b style={{fontWeight:600}}>{AUDIT_FIELDS[k]||k}</b> {auditVal(r.old_data?.[k])} &rarr; <b style={{color:"#161616"}}>{auditVal(r.new_data?.[k])}</b></span>))}</div>}
        {r.action==="UPDATE"&&ch.length===0&&<div style={{marginTop:4,fontSize:11,color:"#A8A8A8"}}>internal fields only ({(r.changed||[]).join(", ")})</div>}
      </div>);})}</div>}
    {!err&&<div style={{display:"flex",justifyContent:"center",marginTop:12}}>{loading?<span style={{fontSize:12,color:"#8D8D8D"}}>Loading...</span>:more&&rows.length>0&&<button onClick={()=>load(false)} style={{padding:"7px 16px",borderRadius:8,border:"1.5px solid #E0E0E0",background:"#fff",fontSize:12,fontWeight:600,cursor:"pointer",color:"#525252"}}>Load older changes</button>}</div>}
  </div>);
}
function SearchSelect({options,value,onChange,placeholder}){
  const [open,setOpen]=useState(false);const [q,setQ]=useState("");
  const filtered=options.filter(o=>(o.label||"").toLowerCase().includes(q.toLowerCase()));
  const selected=options.find(o=>o.value===value);
  return(<div style={{position:"relative"}}><div onClick={()=>setOpen(!open)} style={{...inp,cursor:"pointer",display:"flex",justifyContent:"space-between",alignItems:"center",background:"#fff"}}><span style={{color:selected?"#161616":"#8D8D8D",fontSize:13}}>{selected?selected.label:(placeholder||"-- Select --")}</span><ChevronRight size={13} color="#8D8D8D" style={{transform:open?"rotate(90deg)":"rotate(0)",transition:"transform 0.15s"}}/></div>{open&&(<div style={{position:"absolute",top:"100%",left:0,right:0,background:"#fff",border:"1.5px solid #E0E0E0",borderRadius:8,marginTop:4,zIndex:999,maxHeight:220,overflow:"auto",boxShadow:"0 8px 24px rgba(0,0,0,0.12)"}}><div style={{padding:"8px 10px",borderBottom:"1px solid #F4F4F4",position:"sticky",top:0,background:"#fff"}}><div style={{display:"flex",alignItems:"center",gap:6,background:"#F4F4F4",borderRadius:6,padding:"6px 10px"}}><Search size={13} color="#8D8D8D"/><input autoFocus value={q} onChange={e=>setQ(e.target.value)} placeholder="Type to search..." style={{border:"none",outline:"none",background:"transparent",fontSize:12,width:"100%",fontFamily:"inherit"}}/></div></div>{filtered.length===0?(<div style={{padding:14,textAlign:"center",color:"#8D8D8D",fontSize:12}}>No results</div>):filtered.map(o=>(<div key={o.value} onClick={()=>{onChange(o.value);setOpen(false);setQ("");}} style={{padding:"9px 14px",cursor:"pointer",fontSize:13,fontWeight:value===o.value?600:400,color:value===o.value?P:"#161616",background:value===o.value?"#D0E2FF":"transparent"}} onMouseEnter={e=>{if(value!==o.value)e.currentTarget.style.background="#F8FAFF"}} onMouseLeave={e=>{if(value!==o.value)e.currentTarget.style.background="transparent"}}>{o.label}</div>))}</div>)}</div>);
}

// Multi-store picker. An EMPTY selection means "all stores". Searching then
// "Select these" grabs every match at once -- e.g. "bakery" for all 7 bakeries.
function StoreMultiSelect({stores,value,onChange,width}){
  const [open,setOpen]=useState(false);const [q,setQ]=useState("");const ref=useRef(null);
  useEffect(()=>{if(!open)return;const h=e=>{if(ref.current&&!ref.current.contains(e.target))setOpen(false);};document.addEventListener("mousedown",h);return()=>document.removeEventListener("mousedown",h);},[open]);
  const sel=value||[];const w=width||190;
  const label=sel.length===0?"All stores":sel.length===1?sel[0]:sel.length+" stores";
  const shown=(stores||[]).filter(s=>s.toLowerCase().includes(q.trim().toLowerCase()));
  const toggle=s=>onChange(sel.includes(s)?sel.filter(x=>x!==s):[...sel,s]);
  const link={background:"none",border:"none",color:P,fontSize:11,fontWeight:600,cursor:"pointer",padding:0};
  return(<div ref={ref} style={{position:"relative"}}>
    <button type="button" onClick={()=>setOpen(o=>!o)} style={{...inp,width:w,padding:"6px 10px",fontSize:12,display:"flex",alignItems:"center",justifyContent:"space-between",gap:6,cursor:"pointer",background:"#fff",textAlign:"left"}}><span style={{overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",fontWeight:sel.length?600:400,color:sel.length?P:"#161616"}}>{label}</span><ChevronDown size={14} color="#6F6F6F"/></button>
    {open&&(<div style={{position:"absolute",top:"calc(100% + 4px)",right:0,zIndex:60,width:Math.max(w,250),background:"#fff",border:"1px solid #E0E0E0",borderRadius:10,boxShadow:"0 8px 24px rgba(0,0,0,0.12)",padding:8}}>
      <input autoFocus value={q} onChange={e=>setQ(e.target.value)} placeholder="Search stores..." style={{...inp,padding:"6px 10px",fontSize:12,marginBottom:6}}/>
      <div style={{display:"flex",justifyContent:"space-between",padding:"0 4px 6px"}}><button type="button" style={link} onClick={()=>onChange([])}>All stores</button>{q.trim()&&shown.length>0&&<button type="button" style={link} onClick={()=>onChange([...new Set([...sel,...shown])])}>Select these {shown.length}</button>}</div>
      <div style={{maxHeight:260,overflowY:"auto"}}>{shown.length===0?<div style={{padding:8,fontSize:12,color:"#8D8D8D"}}>No store matches.</div>:shown.map(s=>(<label key={s} style={{display:"flex",alignItems:"center",gap:8,padding:"6px",borderRadius:6,cursor:"pointer",fontSize:12,background:sel.includes(s)?"#EDF5FF":"transparent"}}><input type="checkbox" checked={sel.includes(s)} onChange={()=>toggle(s)}/>{s}</label>))}</div>
    </div>)}
  </div>);
}
function DieselUsageChart({series,stackKeys,height}){
  if(!series||!series.length)return <div style={{padding:28,textAlign:"center",color:"#8D8D8D",fontSize:13}}>No diesel readings in this period.</div>;
  return(<ResponsiveContainer width="100%" height={height||200}><BarChart data={series}><CartesianGrid strokeDasharray="3 3" stroke="#F4F4F4" vertical={false}/><XAxis dataKey="label" fontSize={10} tickLine={false} axisLine={false} interval="preserveStartEnd"/><YAxis fontSize={10} tickLine={false} axisLine={false} width={44} tickFormatter={v=>v>=1000?(v/1000).toFixed(1)+"k":v}/><Tooltip formatter={(v,n)=>[Math.round(v).toLocaleString()+" L",n==="total"?"Used":n]}/>{stackKeys?stackKeys.map((k,i)=>(<Bar key={k} dataKey={k} stackId="u" fill={DIESEL_COLORS[i%DIESEL_COLORS.length]}/>)):<Bar dataKey="total" fill={P} radius={[3,3,0,0]}/>}{stackKeys&&<Legend wrapperStyle={{fontSize:11}}/>}</BarChart></ResponsiveContainer>);
}
function ImplausibleReadingsNote({items}){
  if(!items||!items.length)return null;
  return(<div style={{padding:"10px 14px",borderRadius:8,background:"#FFF8E1",border:"1px solid #FFE082",color:"#7A4F00",fontSize:12,lineHeight:1.55}}>
    <b>{items.length} reading{items.length>1?"s":""} left out of these totals as impossible</b> (over {IMPLAUSIBLE_READING_L.toLocaleString()} L in a single reading):
    {items.slice(0,4).map(r=>{const fix=(r.genHoursOpening!=null&&r.genHoursClosing!=null)?suggestDecimal(r.genHoursOpening,r.genHoursClosing,48):null;return(<div key={r.id}>- {r.storeLoc}, {r.date}: {Math.round(r.usedL).toLocaleString()} L out of the tank{r.dieselLevelActual!=null?<> (tank level typed as {r.dieselLevelActual.toLocaleString()} L)</>:null}{fix!=null?<> - hour meter closing was probably <b>{fix.toLocaleString()}</b>, a missing decimal point</>:null}</div>);})}
    {items.length>4&&<div>- and {items.length-4} more</div>}
    <div style={{marginTop:4}}>Correct the reading and it will be counted again.</div>
  </div>);
}
function MiniStat({label,value,sub,color}){return(<div style={{padding:"10px 12px",background:"#F8F9FB",borderRadius:10,minWidth:0}}><div style={{fontSize:11,color:"#8D8D8D",fontWeight:600}}>{label}</div><div style={{fontSize:18,fontWeight:700,marginTop:2,color:color||"#161616",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{value}</div>{sub&&<div style={{fontSize:11,color:"#8D8D8D",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{sub}</div>}</div>);}
// Dashboard card: diesel used by the chosen stores over a short window. The
// store choice is remembered per browser. "Full report" opens Reports on the
// Diesel Usage tab with the same stores and dates.
function DieselUsagePanel({dieselReadings,dieselDistributions,dieselTransfers,avgDieselPrice,go}){
  const KEY="fp.dash.dieselStores";
  const [stores,setStoresRaw]=useState(()=>{try{const v=JSON.parse(localStorage.getItem(KEY)||"[]");return Array.isArray(v)?v:[];}catch(e){return[];}});
  const setStores=v=>{setStoresRaw(v);try{localStorage.setItem(KEY,JSON.stringify(v));}catch(e){}};
  const [period,setPeriod]=useState("7d");
  const storeList=useMemo(()=>[...new Set((dieselReadings||[]).map(r=>r.storeLoc).filter(Boolean))].sort(),[dieselReadings]);
  const sel=stores.filter(s=>storeList.includes(s));
  const today=new Date().toISOString().split("T")[0];
  const from=period==="7d"?isoDaysAgo(6):period==="30d"?isoDaysAgo(29):today.slice(0,8)+"01";
  const u=dieselUsage({readings:dieselReadings,distributions:dieselDistributions,transfers:dieselTransfers,stores:sel,from,to:today});
  const stackKeys=sel.length>=1&&sel.length<=6?sel:null;
  // Average over days that actually have readings: the window includes today,
  // which usually is not logged yet, so dividing by calendar days understates it.
  const loggedDays=u.series.length;
  const perDay=loggedDays>0?u.total.used/loggedDays:0;
  const scope=sel.length===0?"All stores":sel.length<=2?sel.join(", "):sel.length+" stores";
  const openReport=()=>{try{sessionStorage.setItem("fp.reports.open",JSON.stringify({report:"dieselusage",stores:sel,from,to:today}));}catch(e){}go("reports");};
  const pb=a=>({padding:"5px 11px",borderRadius:7,border:a?"1.5px solid "+P:"1.5px solid #E0E0E0",background:a?"#D0E2FF":"#fff",color:a?P:"#525252",fontSize:11,fontWeight:600,cursor:"pointer"});
  return(<div style={{background:"#fff",borderRadius:14,padding:20,border:"1px solid #E8ECF1",display:"flex",flexDirection:"column",gap:14}}>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:10,flexWrap:"wrap"}}>
      <h3 style={{fontSize:14,fontWeight:700,margin:0,display:"flex",alignItems:"center",gap:8}}><Droplet size={16} color={P}/>Diesel Usage</h3>
      <div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"}}>
        <StoreMultiSelect stores={storeList} value={sel} onChange={setStores}/>
        <div style={{display:"flex",gap:4}}>{[["7d","7 days"],["30d","30 days"],["month","This month"]].map(([k,l])=>(<button key={k} onClick={()=>setPeriod(k)} style={pb(period===k)}>{l}</button>))}</div>
      </div>
    </div>
    <div style={{display:"grid",gridTemplateColumns:window.innerWidth<768?"1fr 1fr":"repeat(4,1fr)",gap:10}}>
      <MiniStat label="Used" value={Math.round(u.total.used).toLocaleString()+" L"} sub={scope}/>
      <MiniStat label="Est. cost" value={fmt(Math.round(u.total.used*avgDieselPrice))} color="#DA1E28" sub={avgDieselPrice>0?"@ "+fmt(Math.round(avgDieselPrice))+"/L":"no purchase prices yet"}/>
      <MiniStat label="Per day" value={Math.round(perDay).toLocaleString()+" L"} sub={loggedDays?"avg over "+loggedDays+" day"+(loggedDays>1?"s":"")+" logged":"nothing logged yet"}/>
      <MiniStat label="Received" value={Math.round(u.total.received).toLocaleString()+" L"} sub="admin deliveries"/>
    </div>
    <ImplausibleReadingsNote items={u.excluded}/>
    <DieselUsageChart series={u.series} stackKeys={stackKeys} height={190}/>
    {u.rows.length>0&&<table style={{width:"100%",borderCollapse:"collapse"}}><thead><tr style={{background:"#F4F4F4"}}>{["Store","Used","Avg / day","Received","Flags"].map(h=>(<th key={h} style={th}>{h}</th>))}</tr></thead><tbody>{u.rows.slice(0,8).map(r=>(<tr key={r.store}><td style={{...tc,fontWeight:600}}>{r.store}</td><td style={tc}>{Math.round(r.used).toLocaleString()} L</td><td style={tc}>{r.days?Math.round(r.used/r.days).toLocaleString()+" L":"-"}</td><td style={tc}>{r.received?Math.round(r.received).toLocaleString()+" L":"-"}</td><td style={{...tc,color:r.flags?"#DA1E28":"#8D8D8D",fontWeight:r.flags?700:400}}>{r.flags||"-"}</td></tr>))}</tbody></table>}
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}><span style={{fontSize:11,color:"#8D8D8D"}}>{u.rows.length>8?"Top 8 of "+u.rows.length+" stores. ":""}Avg / day is per day logged.</span><button onClick={openReport} style={{fontSize:12,color:P,fontWeight:600,background:"none",border:"none",cursor:"pointer",display:"flex",alignItems:"center",gap:3}}>Full report<ChevronRight size={14}/></button></div>
  </div>);
}
function DashPage({vehicles,generators,workOrders,go,fuelLogs,dieselReadings,dieselPurchases,dieselDistributions,dieselTransfers,papers,svcReminders,depotAlert,gasCylinders,imprestAlerts}){
  const av=vehicles.filter(v=>v.status==="Active").length;const ag=generators.filter(g=>g.status==="Active").length;const ow=workOrders.filter(w=>w.status!=="Completed").length;
  const pd=[{name:"Active",value:av,color:"#24A148"},{name:"In Shop",value:vehicles.filter(v=>v.status==="In Shop").length,color:"#F1C21B"},{name:"Out of Svc",value:vehicles.filter(v=>v.status==="Out of Service").length,color:"#DA1E28"}].filter(d=>d.value>0);
  // Real operating costs: fuel logs (naira) + diesel consumption x weighted avg purchase price + WO costs, last 6 months
  const now=new Date();
  const avgDieselPrice=(()=>{const priced=(dieselPurchases||[]).filter(p=>(p.pricePerL||0)>0);const tl=priced.reduce((s,p)=>s+(p.litres||0),0);const tcst=priced.reduce((s,p)=>s+(p.litres||0)*p.pricePerL,0);return tl>0?tcst/tl:0;})();
  const costSeries=[...Array(6)].map((_,i)=>{
    const d=new Date(now.getFullYear(),now.getMonth()-5+i,1);
    const ym=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`;
    const fuel=(fuelLogs||[]).filter(f=>f.date&&f.date.startsWith(ym)).reduce((s,f)=>s+(f.cost||0),0);
    const dieselL=(dieselReadings||[]).filter(r=>r.date&&r.date.startsWith(ym)&&(r.usedL||0)<=IMPLAUSIBLE_READING_L).reduce((s,r)=>s+(r.usedL||0),0);
    const maint=(workOrders||[]).filter(w=>w.due&&w.due.startsWith(ym)).reduce((s,w)=>s+(w.cost||0),0);
    return{m:d.toLocaleDateString("en",{month:"short"}),fuel,diesel:Math.round(dieselL*avgDieselPrice),maint};
  });
  const cur=costSeries[5]||{fuel:0,diesel:0,maint:0};
  const monthlyCost=cur.fuel+cur.diesel+cur.maint;
  // Delta vs last month, pro-rated to the same day-of-month so an early-month view compares fairly
  const prevM=costSeries[4]||{fuel:0,diesel:0,maint:0};
  const prevTotal=prevM.fuel+prevM.diesel+prevM.maint;
  const daysInPrev=new Date(now.getFullYear(),now.getMonth(),0).getDate();
  const prevProRata=prevTotal*(now.getDate()/daysInPrev);
  const costDelta=prevProRata>0?((monthlyCost-prevProRata)/prevProRata*100):null;
  const nairaTick=(v)=>v>=1e6?(v/1e6).toFixed(1)+"M":v>=1e3?(v/1e3).toFixed(0)+"k":v;
  // Needs Attention feed
  const todayStr=now.toISOString().split("T")[0];
  const yest=new Date(Date.now()-864e5).toISOString().split("T")[0];
  const d7=new Date(Date.now()-7*864e5).toISOString().split("T")[0];
  const d14=new Date(Date.now()-14*864e5).toISOString().split("T")[0];
  const d3=new Date(Date.now()-3*864e5).toISOString().split("T")[0];
  const in30=new Date(Date.now()+30*864e5).toISOString().split("T")[0];
  const attention=[];
  const flagByStore={};(dieselReadings||[]).forEach(r=>{if(r.discrepancyFlag&&r.date>=d7)flagByStore[r.storeLoc]=(flagByStore[r.storeLoc]||0)+1;});
  // generators whose meter counts in thousands of hours: last month and this month so far (khMonths) --
  // a whole month's shortfall, so it goes before the single days
  {const tWat=ngDate(Date.now());const pm=new Date(tWat.slice(0,7)+"-01T00:00:00Z");pm.setUTCMonth(pm.getUTCMonth()-1);const lastM=pm.toISOString().slice(0,7);
    (generators||[]).filter(isKhGen).forEach(g=>khMonths(dieselReadings,g,tWat).filter(m=>m.check==="more"&&(m.partial||m.month===lastM)).forEach(m=>attention.push({icon:AlertTriangle,color:"#DA1E28",text:`${g.name}: at least ${m.extra.toLocaleString()} L more diesel ${m.partial?"so far this month":"in "+new Date(m.month+"-01T00:00:00").toLocaleDateString("en-GB",{month:"long"})} than its hour meter explains (checked month by month)`,page:"diesel-mgmt"})));}
  Object.entries(flagByStore).sort((a,b)=>b[1]-a[1]).forEach(([loc,n])=>attention.push({icon:AlertTriangle,color:"#DA1E28",text:`${loc}: ${n} diesel discrepanc${n>1?"ies":"y"} flagged this week`,page:"diesel-mgmt"}));
  const activeStores=new Set((dieselReadings||[]).filter(r=>r.date>=d14).map(r=>r.storeLoc));
  const loggedYest=new Set((dieselReadings||[]).filter(r=>r.date===yest).map(r=>r.storeLoc));
  const missed=[...activeStores].filter(s=>!loggedYest.has(s)).sort();
  if(missed.length)attention.push({icon:Clock,color:"#FF832B",text:`${missed.length} store${missed.length>1?"s":""} didn't log diesel yesterday: ${missed.slice(0,4).join(", ")}${missed.length>4?" +"+(missed.length-4)+" more":""}`,page:"diesel-mgmt"});
  const unconf=(dieselDistributions||[]).filter(d=>!d.confirmed&&d.date<=d3).length;
  if(unconf)attention.push({icon:Send,color:"#FF832B",text:`${unconf} diesel deliver${unconf>1?"ies":"y"} not yet confirmed by stores`,page:"diesel-mgmt"});
  (imprestAlerts||[]).forEach(t=>attention.push({icon:Wallet,color:"#B45309",text:t,page:"imprest"}));
  const gasWaiting=(gasCylinders||[]).filter(c=>c.received===false&&c.purchaseDate<=d3);
  if(gasWaiting.length)attention.push({icon:Flame,color:"#FF832B",text:`${gasWaiting.length} gas cylinder${gasWaiting.length>1?"s":""} sent but not accepted for 3+ days: ${[...new Set(gasWaiting.map(c=>c.storeLoc))].slice(0,4).join(", ")}`,page:"gas"});
  gasFastSince(gasCylinders,d7).slice(0,3).forEach(g=>attention.push({icon:Flame,color:"#E8590C",text:`${g.store}: cooking gas ran out in ${g.days} day${g.days===1?"":"s"} (usually ~${g.expected})`,page:"gas"}));
  const unconfT=(dieselTransfers||[]).filter(t=>t.destType==="store"&&!t.confirmed&&t.date<=d3).length;
  if(unconfT)attention.push({icon:Send,color:"#FF832B",text:`${unconfT} diesel transfer${unconfT>1?"s":""} between stores not yet accepted`,page:"diesel-mgmt"});
  const expiring=(papers||[]).filter(p=>p.expiryDate&&p.expiryDate>=todayStr&&p.expiryDate<=in30).length;
  if(expiring)attention.push({icon:FileCheck,color:"#F1C21B",text:`${expiring} vehicle paper${expiring>1?"s":""} expiring within 30 days`,page:"papers"});
  const overdueSvc=(svcReminders||[]).filter(s=>s.status==="Overdue").length;
  if(overdueSvc)attention.push({icon:Bell,color:"#DA1E28",text:`${overdueSvc} service reminder${overdueSvc>1?"s":""} overdue`,page:"service"});
  const overdueWO=(workOrders||[]).filter(w=>w.status!=="Completed"&&w.due&&w.due<todayStr).length;
  if(overdueWO)attention.push({icon:Wrench,color:"#FF832B",text:`${overdueWO} open work order${overdueWO>1?"s":""} past due`,page:"workorders"});
  // main tank / tanker count vs the books -- first, in red, until corrected or the loss is accepted
  if(depotAlert&&depotAlert.net<0)attention.unshift({icon:AlertTriangle,color:"#DA1E28",text:`${Math.abs(depotAlert.net).toLocaleString()} L of diesel missing at the depot, not yet explained (main tank + diesel tanker${depotAlert.date?", last count "+fmtDayLabel(depotAlert.date):""})`,page:"diesel-mgmt"});
  return(<div style={{display:"flex",flexDirection:"column",gap:18}}>
    <div style={{background:"linear-gradient(135deg,#0F1A2E,#1A3A6B,#0F62FE)",borderRadius:16,padding:"24px 28px",color:"#fff"}}><div style={{fontSize:11,color:"rgba(255,255,255,0.5)",textTransform:"uppercase",letterSpacing:"0.08em"}}>Good morning</div><h2 style={{fontSize:20,fontWeight:700,margin:"4px 0 0"}}>Fleet Overview</h2><p style={{fontSize:13,color:"rgba(255,255,255,0.6)",marginTop:4}}>{av} vehicles + {ag} generators active</p></div>
    <div style={{display:"grid",gridTemplateColumns:window.innerWidth<768?"1fr 1fr":"repeat(4,1fr)",gap:14}}><Kpi icon={Truck} label="Vehicles" value={`${av}/${vehicles.length}`} onClick={()=>go("vehicles")}/><Kpi icon={Zap} label="Generators" value={`${ag}/${generators.length}`} onClick={()=>go("generators")}/><Kpi icon={Wrench} label="Open WOs" value={ow} accent="#FF832B" onClick={()=>go("workorders")}/><Kpi icon={DollarSign} label="Cost This Month" value={fmt(monthlyCost)} sub="Fuel + diesel + maintenance" delta={costDelta} deltaGoodWhenDown/></div>
    {attention.length>0&&<div style={{background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",overflow:"hidden"}}>
      <div style={{padding:"14px 20px",borderBottom:"1px solid #F4F4F4",display:"flex",alignItems:"center",gap:8}}><AlertTriangle size={16} color="#FF832B"/><h3 style={{fontSize:14,fontWeight:700,margin:0}}>Needs Attention</h3><span style={{fontSize:11,fontWeight:700,padding:"2px 9px",borderRadius:10,background:"#FFF3E0",color:"#E65100"}}>{attention.length}</span></div>
      {attention.slice(0,8).map((a,i)=>{const AIcon=a.icon;return(<div key={i} onClick={()=>go(a.page)} style={{display:"flex",alignItems:"center",gap:10,padding:"11px 20px",borderBottom:"1px solid #F8F8F8",cursor:"pointer"}} onMouseEnter={e=>e.currentTarget.style.background="#F8FAFF"} onMouseLeave={e=>e.currentTarget.style.background=""}>
        <AIcon size={15} color={a.color} style={{flexShrink:0}}/><span style={{fontSize:13,color:"#161616",flex:1}}>{a.text}</span><ChevronRight size={14} color="#C6C6C6"/>
      </div>);})}
      {attention.length>8&&<div style={{padding:"8px 20px",fontSize:11,color:"#8D8D8D"}}>{attention.length-8} more items…</div>}
    </div>}
    <DieselUsagePanel dieselReadings={dieselReadings} dieselDistributions={dieselDistributions} dieselTransfers={dieselTransfers} avgDieselPrice={avgDieselPrice} go={go}/>
    <div style={{display:"grid",gridTemplateColumns:"1.5fr 1fr",gap:14}}>
      <div style={{background:"#fff",borderRadius:14,padding:20,border:"1px solid #E8ECF1"}}><h3 style={{fontSize:14,fontWeight:700,margin:"0 0 12px"}}>Operating Costs (last 6 months)</h3><ResponsiveContainer width="100%" height={180}><AreaChart data={costSeries}><CartesianGrid strokeDasharray="3 3" stroke="#F0F0F0"/><XAxis dataKey="m" tick={{fontSize:11,fill:"#8D8D8D"}} axisLine={false} tickLine={false}/><YAxis tick={{fontSize:11,fill:"#8D8D8D"}} axisLine={false} tickLine={false} tickFormatter={nairaTick}/><Tooltip formatter={(v,n)=>[fmt(v),n==="fuel"?"Vehicle Fuel":n==="diesel"?"Gen Diesel":"Maintenance"]}/><Area dataKey="fuel" stroke={P} fill={P+"20"} strokeWidth={2}/><Area dataKey="diesel" stroke="#8A3FFC" fill="#8A3FFC20" strokeWidth={2}/><Area dataKey="maint" stroke="#FF832B" fill="#FF832B20" strokeWidth={2}/></AreaChart></ResponsiveContainer></div>
      <div style={{background:"#fff",borderRadius:14,padding:20,border:"1px solid #E8ECF1"}}><h3 style={{fontSize:14,fontWeight:700,margin:"0 0 8px"}}>Fleet Status</h3><ResponsiveContainer width="100%" height={130}><PieChart><Pie data={pd} cx="50%" cy="50%" innerRadius={38} outerRadius={55} dataKey="value" strokeWidth={0}>{pd.map((e,i)=>(<Cell key={i} fill={e.color}/>))}</Pie></PieChart></ResponsiveContainer><div style={{display:"flex",gap:10,justifyContent:"center"}}>{pd.map(d=>(<span key={d.name} style={{fontSize:11,color:"#525252",display:"flex",alignItems:"center",gap:4}}><span style={{width:7,height:7,borderRadius:"50%",background:d.color}}/>{d.value} {d.name}</span>))}</div></div>
    </div>
    <div style={{background:"#fff",borderRadius:14,padding:20,border:"1px solid #E8ECF1"}}><div style={{display:"flex",justifyContent:"space-between",marginBottom:12}}><h3 style={{fontSize:14,fontWeight:700,margin:0}}>Recent Work Orders</h3><button onClick={()=>go("workorders")} style={{fontSize:12,color:P,fontWeight:600,background:"none",border:"none",cursor:"pointer"}}>View All</button></div>{workOrders.filter(w=>w.status!=="Completed").slice(0,4).map(wo=>(<div key={wo.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"10px 0",borderBottom:"1px solid #F4F4F4"}}><div><div style={{fontSize:13,fontWeight:600}}>{wo.id} - {wo.asset}</div><div style={{fontSize:11,color:"#8D8D8D"}}>{wo.type} - Due {wo.due}</div></div><Badge label={wo.status}/></div>))}</div>
  </div>);
}

function VehiclesPage({vehicles,setVehicles,locations,vehicleGroups,saveVehicleGroups,fuelLogs,workOrders,inspections,papers,svcReminders,canEdit,odoLog,setOdoLog}){
  const [sel,setSel]=useState(null);const [filt,setFilt]=useState("All");const [showAdd,setShowAdd]=useState(false);const [showSnap,setShowSnap]=useState(false);const [editV,setEditV]=useState(null);const [groupFilt,setGroupFilt]=useState("All");const [vQ,setVQ]=useState("");const [selIds,setSelIds]=useState([]);const [bulkGroup,setBulkGroup]=useState("");const [bulkSaving,setBulkSaving]=useState(false);const [showOdo,setShowOdo]=useState(false);const [odoVal,setOdoVal]=useState("");const [odoDate,setOdoDate]=useState(new Date().toISOString().split("T")[0]);
  const calcCostKm=(vid)=>{const vFuel=fuelLogs.filter(f=>!f.isGen&&f.asset===vid).reduce((s,f)=>s+f.cost,0);const vWO=workOrders.filter(w=>!w.isGen&&vehicles.find(x=>x.id===vid&&x.name===w.asset)).reduce((s,w)=>s+(w.cost||0),0);const v=vehicles.find(x=>x.id===vid);const km=v?.km||0;return km>0?Math.round((vFuel+vWO)/km):0;};
  const defForm={name:"",type:"Pickup",year:"2025",status:"Active",km:"0",driver:"",loc:locations[0]||"",nextSvc:"",plate:"",vin:"",group:""};
  const [form,setForm]=useState(defForm);
  const vQuery=vQ.trim().toLowerCase();
  const searched=vQuery?vehicles.filter(v=>[v.name,v.id,v.plate,v.vin,v.driver].some(x=>(x||"").toLowerCase().includes(vQuery))):vehicles;
  const list=searched.filter(v=>(filt==="All"||v.status===filt)&&(groupFilt==="All"||(groupFilt==="__none"?!v.group:v.group===groupFilt)));
  // Bulk group assignment. "Select all" ticks every vehicle currently listed, so
  // a status/group filter narrows exactly what gets assigned.
  const allSelected=list.length>0&&list.every(v=>selIds.includes(v.id));
  const toggleAll=()=>setSelIds(allSelected?[]:list.map(v=>v.id));
  const toggleOne=(id)=>setSelIds(prev=>prev.includes(id)?prev.filter(x=>x!==id):[...prev,id]);
  const onBulkPick=async(val)=>{
    if(val==="__new"){
      const name=(window.prompt("New group name")||"").trim();
      if(!name){setBulkGroup("");return;}
      if(saveVehicleGroups)await saveVehicleGroups([...(vehicleGroups||[]),name]);
      setBulkGroup(name);return;
    }
    setBulkGroup(val);
  };
  const applyBulkGroup=async()=>{
    if(!bulkGroup||!selIds.length)return;
    const grp=bulkGroup==="__none"?"":bulkGroup;
    setBulkSaving(true);
    try{
      for(const id of selIds){await db.updateVehicle(id,{grp});}
      setVehicles(vehicles.map(v=>selIds.includes(v.id)?{...v,group:grp}:v));
      setSelIds([]);setBulkGroup("");
    }catch(e){alert("Error: "+e.message);}
    setBulkSaving(false);
  };
  const handleSave=async()=>{const img=form.type==="Van"?"\ud83d\ude90":form.type.includes("Semi")||form.type.includes("Heavy")?"\ud83d\ude9a":"\ud83d\ude9b";try{if(editV){const up=fromV({...form,year:parseInt(form.year),km:parseInt(form.km)||0,img,id:editV});await db.updateVehicle(editV,up);setVehicles(vehicles.map(v=>v.id===editV?{...v,...form,year:parseInt(form.year),km:parseInt(form.km)||0,img}:v));setEditV(null);}else{const nid=`V-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2,5).toUpperCase()}`;const nv=fromV({id:nid,...form,year:parseInt(form.year),km:parseInt(form.km)||0,img});const saved=await db.addVehicle(nv);if(saved){setVehicles(prev=>[...prev,toV(saved)]);}else{const all=await db.getVehicles();setVehicles(all.map(toV));}}setShowAdd(false);setForm(defForm);}catch(e){alert("Error: "+e.message);}};
  const handleDelete=async(id)=>{if(confirm("Delete this vehicle?")){try{await db.deleteVehicle(id);setVehicles(vehicles.filter(v=>v.id!==id));if(sel===id)setSel(null);}catch(e){alert("Error: "+e.message);}}};
  const startEdit=(v)=>{setForm({name:v.name,type:v.type,year:String(v.year),status:v.status,km:String(v.km||0),driver:v.driver||"",loc:v.loc||locations[0]||"",nextSvc:v.nextSvc||"",plate:v.plate||"",vin:v.vin||"",group:v.group||""});setEditV(v.id);setShowAdd(true);};
  const addOdoReading=async(vid)=>{const val=parseFloat(odoVal);if(!val)return;try{const saved=await db.addOdoLog({asset:vid,reading:val,date:odoDate,type:"manual"});setOdoLog([...odoLog,toOdo(saved)]);await db.updateVehicle(vid,{km:val});setVehicles(vehicles.map(v=>v.id===vid?{...v,km:val}:v));setShowOdo(false);setOdoVal("");}catch(e){alert("Error: "+e.message);}};
  const vOdoHistory=(vid)=>odoLog.filter(o=>o.asset===vid).sort((a,b)=>b.date.localeCompare(a.date));
  if(sel){const v=vehicles.find(x=>x.id===sel);if(!v){setSel(null);return null;}const odoHist=vOdoHistory(v.id);return(<div><div style={{display:"flex",justifyContent:"space-between",marginBottom:16}}><button onClick={()=>setSel(null)} style={{display:"flex",alignItems:"center",gap:4,background:"none",border:"none",cursor:"pointer",color:P,fontSize:13,fontWeight:600}}><ChevronLeft size={16}/> Back</button>{canEdit&&<div style={{display:"flex",gap:6}}><button onClick={()=>{startEdit(v);setSel(null);}} style={{display:"flex",alignItems:"center",gap:4,padding:"7px 14px",borderRadius:8,border:"1.5px solid #E0E0E0",background:"#fff",fontSize:12,fontWeight:600,cursor:"pointer",color:"#525252"}}><Pencil size={13}/>Edit</button><button onClick={()=>handleDelete(v.id)} style={{display:"flex",alignItems:"center",gap:4,padding:"7px 14px",borderRadius:8,border:"1.5px solid #E0E0E0",background:"#fff",fontSize:12,fontWeight:600,cursor:"pointer",color:"#DA1E28"}}><Trash2 size={13}/>Delete</button></div>}</div><div style={{background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",overflow:"hidden"}}><div style={{background:"linear-gradient(135deg,#0F1A2E,#1A3A6B)",padding:"22px 26px",color:"#fff"}}><div style={{display:"flex",alignItems:"center",gap:14}}><span style={{fontSize:36}}>{v.img}</span><div><h2 style={{fontSize:18,fontWeight:700,margin:0}}>{v.name}</h2><div style={{fontSize:12,color:"rgba(255,255,255,0.6)",marginTop:2}}>{v.id} - {v.type} - {v.year}</div></div><div style={{marginLeft:"auto"}}><Badge label={v.status}/></div></div></div><div style={{padding:22,display:"grid",gridTemplateColumns:window.innerWidth<768?"1fr 1fr":"1fr 1fr 1fr",gap:14}}>{[["Odometer",`${(v.km||0).toLocaleString()} km`],["Cost/km",(()=>{const c=calcCostKm(v.id);return c>0?fmt(c):"N/A";})()],["Driver",v.driver||"Unassigned"],["Location",v.loc||"-"],["Plate",v.plate||"-"],["VIN/SN",v.vin||"-"],["Fuel Type",v.fuelType||"-"],["Group",v.group||"-"],["Next Service",v.nextSvc||"-"],["Fuel Costs (Life)",v.fuelCostLife?fmt(v.fuelCostLife):"-"],["Service Costs (Life)",v.svcCostLife?fmt(v.svcCostLife):"-"]].map(([l,val])=>(<div key={l}><div style={{fontSize:11,color:"#8D8D8D"}}>{l}</div><div style={{fontSize:14,fontWeight:600,marginTop:2}}>{val}</div></div>))}</div></div>{canEdit&&<div style={{marginTop:14,display:"flex",gap:8}}><button onClick={()=>setShowOdo(true)} style={{display:"flex",alignItems:"center",gap:5,padding:"9px 16px",borderRadius:9,background:P,color:"#fff",border:"none",fontSize:12,fontWeight:600,cursor:"pointer"}}><Gauge size={14}/>Update Odometer</button></div>}{showOdo&&(<Modal title="Update Odometer Reading" onClose={()=>setShowOdo(false)}><div style={{padding:"10px 0 6px",background:"#F4F4F4",borderRadius:8,textAlign:"center",marginBottom:14}}><div style={{fontSize:11,color:"#8D8D8D"}}>Current Reading</div><div style={{fontSize:20,fontWeight:700}}>{(v.km||0).toLocaleString()} km</div></div><div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}><Field label="New Reading (km) *"><input style={inp} type="number" placeholder="e.g. 29100" value={odoVal} onChange={e=>setOdoVal(e.target.value)}/></Field><Field label="Date"><input style={inp} type="date" value={odoDate} onChange={e=>setOdoDate(e.target.value)}/></Field></div><div style={{display:"flex",gap:10,justifyContent:"flex-end",marginTop:8}}><button onClick={()=>setShowOdo(false)} style={{padding:"9px 20px",borderRadius:8,border:"1.5px solid #E0E0E0",background:"#fff",color:"#525252",fontSize:13,fontWeight:600,cursor:"pointer"}}>Cancel</button><button onClick={()=>addOdoReading(v.id)} disabled={!odoVal} style={{padding:"9px 20px",borderRadius:8,border:"none",background:odoVal?P:"#C6C6C6",color:"#fff",fontSize:13,fontWeight:600,cursor:odoVal?"pointer":"not-allowed"}}><Save size={14}/> Save</button></div></Modal>)}{(()=>{const vFuel=fuelLogs.filter(f=>f.asset===v.id&&!f.isGen);const vDist=meterDeltas(vFuel);const vUsual=usualKmPerL(vDist);const vFuelShown=[...vFuel].sort((a,b)=>b.date.localeCompare(a.date)||(b.reading||0)-(a.reading||0));const vWO=workOrders.filter(w=>w.asset===v.name);const vInsp=inspections?inspections.filter(i=>i.vehicle===v.id):[];const vPapers=papers?papers.filter(p=>p.vehicle===v.id):[];const vSvc=svcReminders?svcReminders.filter(s=>s.vehicle===v.id):[];return(<div style={{marginTop:14,background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",padding:18}}><h4 style={{fontSize:13,fontWeight:700,marginBottom:12}}>Vehicle History</h4>
{vFuel.length>0&&<div style={{marginBottom:16}}><div style={{fontSize:12,fontWeight:600,color:P,marginBottom:6}}>Fuel Logs ({vFuel.length}){vUsual&&<span style={{color:"#8D8D8D",fontWeight:500}}> - usual {vUsual.toFixed(1)} km/L</span>}</div><table style={{width:"100%",borderCollapse:"collapse"}}><thead><tr style={{background:"#F4F4F4"}}>{["Date","Litres","Cost","Reading","Distance","km/L","Type","Station"].map(h=>(<th key={h} style={th}>{h}</th>))}</tr></thead><tbody>{vFuelShown.slice(0,10).map(f=>(<tr key={f.id}><td style={tc}>{f.date}</td><td style={tc}>{f.litres} L</td><td style={{...tc,fontWeight:600}}>{fmt(f.cost)}</td><td style={tc}>{f.reading?.toLocaleString()||"-"} km</td><td style={tc}>{(()=>{const d=vDist.get(f.id)||{};if(d.flag==="none")return <span title="No usable odometer reading on this entry (blank, or a placeholder like 111111)" style={{color:"#A8A8A8",fontSize:12}}>no reading</span>;if(d.flag==="same")return <span title="Same reading as the previous fill - the odometer was not read, so this distance lands on the next fill" style={{color:"#A8A8A8",fontSize:12}}>not updated</span>;if(d.flag==="seq")return <span title="Out of sequence with the readings around it - probably a typo" style={{color:"#DA1E28",fontWeight:600,fontSize:12}}>check reading</span>;if(d.delta==null)return <span style={{color:"#A8A8A8"}}>-</span>;return <div><span style={{fontWeight:600,color:"#0043CE"}}>{d.delta.toLocaleString()} km</span>{d.since&&<div title="Measured from the last usable reading - the fills in between had none" style={{fontSize:10,color:"#8D8D8D"}}>since {d.since}</div>}</div>;})()}</td><td style={tc}>{(()=>{const d=vDist.get(f.id)||{};if(!(d.delta>0&&d.litres>0))return <span style={{color:"#A8A8A8"}}>-</span>;const k=d.delta/d.litres;const vs=vUsual?(k<vUsual?Math.round((1-k/vUsual)*100)+"% below":Math.round((k/vUsual-1)*100)+"% above")+" the usual "+vUsual.toFixed(1)+" km/L for this vehicle":"";const sp=d.since?"Covers every fill since "+d.since+": "+d.delta.toLocaleString()+" km on "+Math.round(d.litres)+" L":"";return <span title={[vs,sp].filter(Boolean).join(". ")} style={{fontWeight:700,color:kmPerLColor(k,vUsual)}}>{k.toFixed(1)}</span>;})()}</td><td style={tc}>{f.fuelType||"-"}</td><td style={tc}>{f.station||"-"}</td></tr>))}</tbody></table>{vFuel.length>10&&<div style={{fontSize:11,color:"#8D8D8D",marginTop:4}}>{vFuel.length-10} more entries...</div>}</div>}
{vWO.length>0&&<div style={{marginBottom:16}}><div style={{fontSize:12,fontWeight:600,color:"#FF832B",marginBottom:6}}>Work Orders ({vWO.length})</div><table style={{width:"100%",borderCollapse:"collapse"}}><thead><tr style={{background:"#F4F4F4"}}>{["ID","Type","Status","Priority","Cost","Due"].map(h=>(<th key={h} style={th}>{h}</th>))}</tr></thead><tbody>{vWO.slice(0,10).map(w=>(<tr key={w.id}><td style={tc}>{w.id}</td><td style={tc}>{w.type}</td><td style={tc}><Badge label={w.status}/></td><td style={tc}><Badge label={w.priority}/></td><td style={tc}>{w.cost?fmt(w.cost):"-"}</td><td style={tc}>{w.due||"-"}</td></tr>))}</tbody></table></div>}
{vInsp.length>0&&<div style={{marginBottom:16}}><div style={{fontSize:12,fontWeight:600,color:"#24A148",marginBottom:6}}>Inspections ({vInsp.length})</div><table style={{width:"100%",borderCollapse:"collapse"}}><thead><tr style={{background:"#F4F4F4"}}>{["Date","Driver","Result"].map(h=>(<th key={h} style={th}>{h}</th>))}</tr></thead><tbody>{vInsp.slice(0,10).map(i=>(<tr key={i.id}><td style={tc}>{i.date}</td><td style={tc}>{i.driver}</td><td style={tc}><Badge label={i.status}/></td></tr>))}</tbody></table></div>}
{vPapers.length>0&&<div style={{marginBottom:16}}><div style={{fontSize:12,fontWeight:600,color:"#6929C4",marginBottom:6}}>Documents ({vPapers.length})</div><table style={{width:"100%",borderCollapse:"collapse"}}><thead><tr style={{background:"#F4F4F4"}}>{["Document","Issue","Expiry","Status"].map(h=>(<th key={h} style={th}>{h}</th>))}</tr></thead><tbody>{vPapers.map(p=>(<tr key={p.id}><td style={tc}>{p.docType}</td><td style={tc}>{p.issueDate||"-"}</td><td style={tc}>{p.expiryDate||"-"}</td><td style={tc}><Badge label={p.status}/></td></tr>))}</tbody></table></div>}
{vSvc.length>0&&<div><div style={{fontSize:12,fontWeight:600,color:"#DA1E28",marginBottom:6}}>Service Reminders ({vSvc.length})</div><table style={{width:"100%",borderCollapse:"collapse"}}><thead><tr style={{background:"#F4F4F4"}}>{["Type","Status","Next Due","Next Km"].map(h=>(<th key={h} style={th}>{h}</th>))}</tr></thead><tbody>{vSvc.map(s=>(<tr key={s.id}><td style={tc}>{s.type}</td><td style={tc}><Badge label={s.status}/></td><td style={tc}>{s.nextDueDate||"-"}</td><td style={tc}>{s.nextDueKm?.toLocaleString()||"-"}</td></tr>))}</tbody></table></div>}
{vFuel.length===0&&vWO.length===0&&vInsp.length===0&&<div style={{color:"#8D8D8D",fontSize:12}}>No history yet</div>}
</div>);})()}
{odoHist.length>0&&<div style={{marginTop:14,background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",padding:18}}><h4 style={{fontSize:13,fontWeight:700,marginBottom:10}}>Odometer History</h4><table style={{width:"100%",borderCollapse:"collapse"}}><thead><tr style={{background:"#F4F4F4"}}>{["Date","Reading","Source"].map(h=>(<th key={h} style={th}>{h}</th>))}</tr></thead><tbody>{odoHist.map(o=>(<tr key={o.id}><td style={tc}>{o.date}</td><td style={{...tc,fontWeight:600}}>{o.reading.toLocaleString()} km</td><td style={tc}><span style={{fontSize:11,padding:"2px 8px",borderRadius:4,background:o.type==="fuel"?"#D0E2FF":"#F4F4F4",color:o.type==="fuel"?P:"#525252",fontWeight:600}}>{o.type==="fuel"?"Fuel Log":"Manual"}</span></td></tr>))}</tbody></table></div>}</div>);}
  return(<div style={{display:"flex",flexDirection:"column",gap:14}}>
    <div style={{display:"flex",justifyContent:"space-between",gap:10,flexWrap:"wrap"}}><div style={{display:"flex",gap:6,flexWrap:"wrap",alignItems:"center"}}>{["All","Active","In Shop","Out of Service"].map(s=>(<button key={s} onClick={()=>{setFilt(s);setSelIds([]);}} style={{padding:"6px 14px",borderRadius:7,border:filt===s?`1.5px solid ${P}`:"1.5px solid #E0E0E0",background:filt===s?"#D0E2FF":"#fff",color:filt===s?P:"#525252",fontSize:12,fontWeight:600,cursor:"pointer"}}>{s} ({s==="All"?searched.length:searched.filter(v=>v.status===s).length})</button>))}<select value={groupFilt} onChange={e=>{setGroupFilt(e.target.value);setSelIds([]);}} style={{...inp,width:165,padding:"6px 10px",fontSize:12}}><option value="All">All groups</option>{(vehicleGroups||[]).map(g=>(<option key={g} value={g}>{g}</option>))}<option value="__none">(No group)</option></select><div style={{position:"relative",display:"flex",alignItems:"center"}}><Search size={14} color="#8D8D8D" style={{position:"absolute",left:10,pointerEvents:"none"}}/><input value={vQ} onChange={e=>{setVQ(e.target.value);setSelIds([]);}} placeholder="Search name, plate, VIN or driver..." style={{...inp,width:250,padding:"6px 28px 6px 30px",fontSize:12}}/>{vQ&&<button onClick={()=>{setVQ("");setSelIds([]);}} title="Clear search" style={{position:"absolute",right:6,background:"none",border:"none",cursor:"pointer",display:"flex",alignItems:"center",padding:2}}><X size={13} color="#8D8D8D"/></button>}</div></div>{canEdit&&<button onClick={()=>{setEditV(null);setForm(defForm);setShowAdd(true);}} style={{display:"flex",alignItems:"center",gap:5,padding:"8px 16px",borderRadius:9,background:P,color:"#fff",border:"none",fontSize:12,fontWeight:600,cursor:"pointer"}}><Plus size={15}/>Add Vehicle</button>}</div>
    {canEdit&&selIds.length>0&&(<div style={{display:"flex",alignItems:"center",gap:10,padding:"10px 14px",borderRadius:10,background:"#EDF5FF",border:"1px solid #A6C8FF",flexWrap:"wrap"}}>
      <span style={{fontSize:13,fontWeight:700,color:"#0043CE"}}>{selIds.length} vehicle{selIds.length>1?"s":""} selected</span>
      <select value={bulkGroup} onChange={e=>onBulkPick(e.target.value)} style={{...inp,width:200,padding:"7px 10px",fontSize:12}}>
        <option value="">Assign to group...</option>
        {(vehicleGroups||[]).map(g=>(<option key={g} value={g}>{g}</option>))}
        <option value="__none">Remove from group</option>
        <option value="__new">+ New group...</option>
      </select>
      <button onClick={applyBulkGroup} disabled={!bulkGroup||bulkSaving} style={{padding:"8px 18px",borderRadius:8,border:"none",background:(bulkGroup&&!bulkSaving)?P:"#C6C6C6",color:"#fff",fontSize:12,fontWeight:700,cursor:(bulkGroup&&!bulkSaving)?"pointer":"not-allowed"}}>{bulkSaving?"Applying...":"Apply"}</button>
      <button onClick={()=>{setSelIds([]);setBulkGroup("");}} style={{padding:"8px 14px",borderRadius:8,border:"1.5px solid #E0E0E0",background:"#fff",color:"#525252",fontSize:12,fontWeight:600,cursor:"pointer"}}>Clear</button>
    </div>)}
    <div style={{background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",overflow:"hidden"}}><table style={{width:"100%",borderCollapse:"collapse"}}><thead><tr style={{background:"#F4F4F4"}}>{canEdit&&<th style={{...th,width:36}}><input type="checkbox" title="Select all" checked={allSelected} onChange={toggleAll} style={{cursor:"pointer"}}/></th>}{["Vehicle","Type","Group","Status","Driver","Mileage","Cost/km"].map(h=>(<th key={h} style={th}>{h}</th>))}{canEdit&&<th style={th}>Actions</th>}</tr></thead><tbody>{list.length===0&&(<tr><td colSpan={canEdit?9:7} style={{...tc,textAlign:"center",color:"#8D8D8D",padding:"26px 12px"}}>{vQuery?<>No vehicles matching "{vQ}".</>:"No vehicles match these filters."}</td></tr>)}{list.map(v=>(<tr key={v.id} style={{cursor:"pointer",background:selIds.includes(v.id)?"#F8FAFF":""}}>{canEdit&&<td style={tc}><input type="checkbox" checked={selIds.includes(v.id)} onChange={()=>toggleOne(v.id)} style={{cursor:"pointer"}}/></td>}<td style={tc} onClick={()=>setSel(v.id)}><div style={{display:"flex",alignItems:"center",gap:8}}><span style={{fontSize:18}}>{v.img}</span><div><div style={{fontWeight:600}}>{v.name}</div><div style={{fontSize:11,color:"#8D8D8D"}}>{v.id}</div></div></div></td><td style={tc} onClick={()=>setSel(v.id)}>{v.type}</td><td style={tc} onClick={()=>setSel(v.id)}>{v.group?<span style={{fontSize:11,fontWeight:600,padding:"3px 9px",borderRadius:20,background:"#EDF5FF",color:"#0043CE"}}>{v.group}</span>:<span style={{color:"#C6C6C6"}}>-</span>}</td><td style={tc} onClick={()=>setSel(v.id)}><Badge label={v.status}/></td><td style={tc} onClick={()=>setSel(v.id)}>{v.driver||"Unassigned"}</td><td style={tc} onClick={()=>setSel(v.id)}>{(v.km||0).toLocaleString()} km</td><td style={tc} onClick={()=>setSel(v.id)}>{(()=>{const c=calcCostKm(v.id);return c>0?fmt(c):"-";})()}</td>{canEdit&&<td style={tc}><div style={{display:"flex",gap:4}}><button onClick={(e)=>{e.stopPropagation();startEdit(v);}} style={{padding:"4px 8px",borderRadius:5,border:"1px solid #E0E0E0",background:"#fff",cursor:"pointer"}}><Pencil size={12} color="#525252"/></button><button onClick={(e)=>{e.stopPropagation();handleDelete(v.id);}} style={{padding:"4px 8px",borderRadius:5,border:"1px solid #E0E0E0",background:"#fff",cursor:"pointer"}}><Trash2 size={12} color="#DA1E28"/></button></div></td>}</tr>))}</tbody></table></div>
    {showAdd&&(<Modal title={editV?"Edit Vehicle":"Add New Vehicle"} onClose={()=>{setShowAdd(false);setEditV(null);}}><Field label="Vehicle Name *"><input style={inp} placeholder="e.g. Toyota Hilux GD-6" value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></Field><div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}><Field label="Type"><select style={inp} value={form.type} onChange={e=>setForm({...form,type:e.target.value})}><option>Pickup</option><option>Van</option><option>Box Truck</option><option>Light Truck</option><option>Heavy Truck</option><option>Semi Truck</option><option>Tipper</option></select></Field><Field label="Year"><input style={inp} type="number" value={form.year} onChange={e=>setForm({...form,year:e.target.value})}/></Field></div><div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}><Field label="Status"><select style={inp} value={form.status} onChange={e=>setForm({...form,status:e.target.value})}><option>Active</option><option>In Shop</option><option>Out of Service</option></select></Field><Field label="Mileage (km)"><input style={inp} type="number" value={form.km} onChange={e=>setForm({...form,km:e.target.value})}/></Field></div><div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}><Field label="Plate"><input style={inp} placeholder="LAG-123-AB" value={form.plate} onChange={e=>setForm({...form,plate:e.target.value})}/></Field><Field label="VIN/SN"><input style={inp} placeholder="Vehicle ID number" value={form.vin||""} onChange={e=>setForm({...form,vin:e.target.value})}/></Field></div><Field label="Driver"><input style={inp} placeholder="Driver name" value={form.driver} onChange={e=>setForm({...form,driver:e.target.value})}/></Field><Field label="Group"><select style={inp} value={form.group||""} onChange={e=>setForm({...form,group:e.target.value})}><option value="">-- No group --</option>{(vehicleGroups||[]).map(g=>(<option key={g} value={g}>{g}</option>))}</select></Field><div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}><Field label="Location"><select style={inp} value={form.loc} onChange={e=>setForm({...form,loc:e.target.value})}><option value="">-- Select Location --</option>{locations.map(l=>(<option key={l}>{l}</option>))}</select></Field><Field label="Next Service"><input style={inp} type="date" value={form.nextSvc} onChange={e=>setForm({...form,nextSvc:e.target.value})}/></Field></div><div style={{display:"flex",gap:10,justifyContent:"flex-end",marginTop:8}}><button onClick={()=>{setShowAdd(false);setEditV(null);}} style={{padding:"9px 20px",borderRadius:8,border:"1.5px solid #E0E0E0",background:"#fff",color:"#525252",fontSize:13,fontWeight:600,cursor:"pointer"}}>Cancel</button><button onClick={handleSave} disabled={!form.name} style={{display:"flex",alignItems:"center",gap:6,padding:"9px 20px",borderRadius:8,border:"none",background:form.name?P:"#C6C6C6",color:"#fff",fontSize:13,fontWeight:600,cursor:form.name?"pointer":"not-allowed"}}><Save size={14}/>{editV?"Update":"Save"}</button></div></Modal>)}
  </div>);
}


function MeterSnap({generators,setGenerators,odoLog,setOdoLog,embedded}){
  const [gen,setGen]=useState("");const [photo,setPhoto]=useState(null);const [preview,setPreview]=useState("");
  const [reading,setReading]=useState("");const [readingType,setReadingType]=useState("hours");
  const [analyzing,setAnalyzing]=useState(false);const [confirmed,setConfirmed]=useState(false);
  const [saving,setSaving]=useState(false);const [msg,setMsg]=useState("");const [aiNotes,setAiNotes]=useState("");const [fuelLitres,setFuelLitres]=useState("");const [dieselBought,setDieselBought]=useState("");const [notes,setNotes]=useState("");
  const fileRef={current:null};

  const handlePhoto=async(e)=>{
    const file=e.target.files?.[0];if(!file)return;
    setPhoto(file);setMsg("");setAiNotes("");setReading("");setConfirmed(false);
    const reader=new FileReader();
    reader.onload=(ev)=>{setPreview(ev.target.result);analyzeImage(ev.target.result);};
    reader.readAsDataURL(file);
  };

  const analyzeImage=async(base64)=>{
    setAnalyzing(true);setMsg("Analyzing meter image...");
    try{
      const imgData=base64.split(",")[1];
      const mediaType=base64.startsWith("data:image/png")?"image/png":"image/jpeg";
      const resp=await fetch("https://api.anthropic.com/v1/messages",{
        method:"POST",headers:{"Content-Type":"application/json","anthropic-dangerous-direct-browser-access":"true"},
        body:JSON.stringify({
          model:"claude-sonnet-4-20250514",max_tokens:500,
          messages:[{role:"user",content:[
            {type:"image",source:{type:"base64",media_type:mediaType,data:imgData}},
            {type:"text",text:"This is a generator control panel display (commonly DCP-10 or similar). Extract ALL visible readings. These displays typically show: frequency (Hz), RPM, and run hours (labeled Kh, kh, h, or hrs). The run hours reading is the most important one.\n\nReply in JSON only, no markdown backticks:\n{\"readings\": [{\"type\": \"hours\" or \"rpm\" or \"frequency\" or \"voltage\" or \"fuel_level\", \"value\": number, \"unit\": string, \"confidence\": \"high\" or \"medium\" or \"low\"}], \"primary_hours\": number, \"fuel_gauge_percent\": number or null, \"notes\": string}\n\nIMPORTANT: Kh means kilohours (multiply the displayed value by 1000 to get total hours). For example 13.49 Kh = 13490 hours, 18.88 Kh = 18880 hours. If the unit is just h or hrs, the value IS the hours directly. Always return primary_hours as the TOTAL hours (already converted if Kh). If you see a fuel gauge bar, estimate the fill level as a percentage (0-100). The app will convert this to litres based on tank capacity. If display is off or unreadable, set primary_hours to 0."}
          ]}]
        })
      });
      const data=await resp.json();
      const txt=data.content?.[0]?.text||"";
      try{
        const clean=txt.replace(/```json|```/g,"").trim();
        const parsed=JSON.parse(clean);
        setReading(String(parsed.primary_hours||""));
        setReadingType("hours");
        if(parsed.fuel_gauge_percent!=null){const g=generators.find(x=>x.id===gen);const tank=g?.tank||0;if(tank>0)setFuelLitres(String(Math.round(tank*parsed.fuel_gauge_percent/100)));else setFuelLitres("");}
        const allReadings=(parsed.readings||[]).map(r=>r.value+" "+r.unit+" ("+r.type+")").join(", ");
        setAiNotes(allReadings+(parsed.notes?" | "+parsed.notes:""));
        setMsg(parsed.primary_hours>0?"Readings detected! Please verify.":"Could not read clearly - please enter manually.");
      }catch{setMsg("Could not parse reading - please enter manually");setAiNotes(txt);}
    }catch(e){setMsg("Analysis failed: "+e.message);}
    setAnalyzing(false);
  };

  const handleSave=async()=>{
    if(!gen||!reading)return;setSaving(true);setMsg("");
    const val=parseFloat(reading);
    const fuel=parseFloat(fuelLitres)||null;
    const diesel=parseFloat(dieselBought)||0;
    try{
      // Try to get location
      let loc=null;
      try{const pos=await new Promise((res,rej)=>navigator.geolocation.getCurrentPosition(res,rej,{timeout:5000}));loc={lat:pos.coords.latitude,lng:pos.coords.longitude};}catch{}
      // Upload photo to Supabase Storage
      let photoUrl="";
      if(photo){
        const up=await uploadMeterPhoto(photo,"meter-readings",gen);
        if(up.error){setMsg("Photo upload failed: "+up.error);if(!confirmWithoutPhoto("meter photo",up.error)){setSaving(false);return;}}
        photoUrl=up.url;
      }
      // Save reading log with all data
      const now=new Date();
      const logEntry={asset:gen,reading:val,date:now.toISOString().split("T")[0],type:"photo",fuel_litres:fuel,diesel_bought:diesel,photo_url:photoUrl,location:loc?JSON.stringify(loc):null,notes:notes,timestamp:now.toISOString()};
      const saved=await db.addOdoLog(logEntry);
      if(saved){setOdoLog(prev=>[...prev,toOdo(saved)]);}
      // Update generator hours
      await db.updateGenerator(gen,{hrs:val});
      setGenerators(prev=>prev.map(g=>g.id===gen?{...g,hrs:val}:g));
      // Check for discrepancy flag
      const prevLogs=odoLog.filter(o=>o.asset===gen).sort((a,b)=>b.date.localeCompare(a.date));
      if(prevLogs.length>0&&diesel>0){
        const lastReading=prevLogs[0].reading;
        const hrsUsed=val-lastReading;
        const genData=generators.find(g=>g.id===gen);
        const avgLPerHr=genData?.tank?genData.tank/10:15;
        const expectedDiesel=hrsUsed*avgLPerHr;
        const diff=Math.abs(diesel-expectedDiesel);
        if(diff>expectedDiesel*0.4){
          setMsg("Saved! WARNING: Diesel purchased ("+diesel+"L) vs expected consumption (~"+Math.round(expectedDiesel)+"L for "+hrsUsed.toFixed(0)+" hrs) shows a significant discrepancy.");
        }else{setMsg("Reading saved! Diesel usage looks consistent.");}
      }else{setMsg("Reading saved successfully!");}
      setConfirmed(true);
      setTimeout(()=>{setPhoto(null);setPreview("");setReading("");setGen("");setFuelLitres("");setDieselBought("");setNotes("");setConfirmed(false);setMsg("");setAiNotes("");},4000);
    }catch(e){setMsg("Error: "+e.message);}
    setSaving(false);
  };

  const inner=(<div>
      <Field label="Generator *"><SearchSelect options={generators.map(g=>({value:g.id,label:g.name+" ("+g.id+")"}))} value={gen} onChange={v=>setGen(v)} placeholder="Select generator..."/></Field>
      {gen&&<><div style={{marginBottom:14}}><label style={{display:"block",fontSize:12,fontWeight:600,color:"#525252",marginBottom:6}}>Photo of Meter</label>
        {!preview?(<div onClick={()=>document.getElementById("meter-file-input").click()} style={{border:"2px dashed #D0E2FF",borderRadius:12,padding:"30px 20px",textAlign:"center",cursor:"pointer",background:"#F8FAFF"}}><Camera size={32} color={P} style={{marginBottom:8}}/><div style={{fontSize:13,fontWeight:600,color:P}}>Tap to take photo</div><div style={{fontSize:11,color:"#8D8D8D",marginTop:4}}>or choose from gallery</div></div>)
        :(<div style={{position:"relative"}}><img src={preview} style={{width:"100%",borderRadius:12,maxHeight:300,objectFit:"cover"}}/><button onClick={()=>{setPreview("");setPhoto(null);setReading("");setAiNotes("");setFuelLitres("");}} style={{position:"absolute",top:8,right:8,background:"rgba(0,0,0,0.6)",border:"none",borderRadius:"50%",width:28,height:28,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer"}}><X size={14} color="#fff"/></button></div>)}
        <input id="meter-file-input" type="file" accept="image/*" capture="environment" style={{display:"none"}} onChange={handlePhoto}/></div>
        {analyzing&&<div style={{display:"flex",alignItems:"center",gap:8,padding:12,background:"#D0E2FF",borderRadius:8,marginBottom:12}}><div style={{width:18,height:18,border:"2px solid "+P,borderTop:"2px solid transparent",borderRadius:"50%",animation:"spin 1s linear infinite"}}/><span style={{fontSize:12,fontWeight:600,color:P}}>Analyzing meter...</span></div>}
        {aiNotes&&<div style={{padding:10,background:"#F4F4F4",borderRadius:8,fontSize:12,color:"#525252",marginBottom:12}}>AI: {aiNotes}</div>}
        <div style={{background:"#F8FAFF",borderRadius:10,padding:14,marginBottom:12,border:"1px solid #D0E2FF"}}>
          <div style={{fontSize:11,fontWeight:700,color:P,marginBottom:10,textTransform:"uppercase",letterSpacing:"0.05em"}}>Detected Readings</div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            <Field label="Run Hours *"><input style={{...inp,fontSize:20,fontWeight:700,textAlign:"center"}} type="number" step="0.1" placeholder="0" value={reading} onChange={e=>setReading(e.target.value)}/></Field>
            <Field label="Fuel Level (L)"><input style={{...inp,fontSize:20,fontWeight:700,textAlign:"center"}} type="number" placeholder="-" value={fuelLitres} onChange={e=>setFuelLitres(e.target.value)}/></Field>
          </div>
          {fuelLitres&&(()=>{const g=generators.find(x=>x.id===gen);const tank=g?.tank||0;const pct=tank>0?Math.min(100,Math.round(parseFloat(fuelLitres)/tank*100)):50;return <div style={{marginTop:8}}><div style={{height:10,borderRadius:5,background:"#E0E0E0",overflow:"hidden"}}><div style={{height:"100%",borderRadius:5,background:pct>50?"#24A148":pct>20?"#FF832B":"#DA1E28",width:pct+"%",transition:"width 0.3s"}}/></div>{tank>0&&<div style={{fontSize:11,color:"#8D8D8D",marginTop:4}}>{fuelLitres}L of {tank}L tank ({pct}%)</div>}</div>;})()}
        </div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
          <Field label="Diesel Bought (L)"><input style={inp} type="number" placeholder="e.g. 200 (if refueled)" value={dieselBought} onChange={e=>setDieselBought(e.target.value)}/></Field>
          <Field label="Notes"><input style={inp} placeholder="e.g. refueled today" value={notes} onChange={e=>setNotes(e.target.value)}/></Field>
        </div>
        {msg&&<div style={{marginTop:10,padding:10,borderRadius:8,background:msg.startsWith("Error")?"#DA1E2818":confirmed?"#24A14818":"#D0E2FF",color:msg.startsWith("Error")?"#DA1E28":confirmed?"#24A148":P,fontSize:12,fontWeight:500}}>{msg}</div>}
        <button onClick={handleSave} disabled={!reading||saving||confirmed} style={{width:"100%",marginTop:14,padding:"13px",borderRadius:10,border:"none",background:(reading&&!saving&&!confirmed)?P:"#C6C6C6",color:"#fff",fontSize:14,fontWeight:700,cursor:(reading&&!saving&&!confirmed)?"pointer":"not-allowed"}}>{saving?"Saving...":confirmed?"Saved!":"Confirm & Save Reading"}</button>
      </>}
    </div>);
  if(embedded)return inner;
  return(<div style={{maxWidth:500,margin:"0 auto"}}><div style={{background:"#fff",borderRadius:16,border:"1px solid #E8ECF1",overflow:"hidden"}}>
    <div style={{background:"linear-gradient(135deg,#0F1A2E,#1A3A6B)",padding:"20px 24px",color:"#fff"}}><div style={{display:"flex",alignItems:"center",gap:10}}><Camera size={22}/><div><h3 style={{fontSize:16,fontWeight:700,margin:0}}>Snap Meter Reading</h3><div style={{fontSize:11,color:"rgba(255,255,255,0.6)"}}>Take a photo of your generator meter</div></div></div></div>
    <div style={{padding:20}}>{inner}</div>
  </div></div>);
}

// A kilo-hour generator's month-by-month check (khMonths): Discrepancies tab and the generator's page.
function KhMonthlyCard({gen,readings,max=6}){
  const rows=khMonths(readings,gen,ngDate(Date.now())).slice(0,max);
  const mName=m=>new Date(m+"-01T00:00:00").toLocaleDateString("en-GB",{month:"short",year:"numeric"});
  const L=n=>Math.round(n).toLocaleString()+" L";
  const pill=(r)=>{const st={more:["#FFF1F1","#DA1E28",`At least ${L(r.extra||0)} too much`],less:["#EDF5FF","#0043CE","Used less than expected"],ok:["#DEFBE6","#198038",r.partial?"OK so far":"OK"],none:["#F4F4F4","#6F6F6F","No usual rate yet"]}[r.check];
    return <span title={r.check==="less"?"Usually a reading mistake, not theft":r.check==="more"?"Even at the most hours the meter allows, this is more diesel than the generator burns":undefined} style={{fontSize:11,fontWeight:700,padding:"3px 9px",borderRadius:10,background:st[0],color:st[1],whiteSpace:"nowrap"}}>{st[2]}</span>;};
  return(<div style={{background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",overflow:"hidden",marginBottom:14}}>
    <div style={{padding:"14px 18px",borderBottom:"1px solid #E8ECF1"}}>
      <div style={{fontSize:14,fontWeight:700}}>{gen.name}: checked month by month</div>
      <div style={{fontSize:12,color:"#6F6F6F",marginTop:4,lineHeight:1.5}}>Its hour meter counts in thousands of hours: each 0.01 on the panel is 10 hours of running, so a single day can't be judged. Each month, the diesel that left its tank is compared with the hours the meter moved (give or take one 10-hour step), at its usual rate over the 3 months before. A month is flagged when the diesel is more than 20% above the most those hours could burn.</div>
    </div>
    {rows.length===0?<div style={{padding:20,fontSize:13,color:"#8D8D8D"}}>No readings yet.</div>
    :<div style={{overflow:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",minWidth:680}}><thead><tr style={{background:"#F4F4F4"}}>{["Month","Diesel used","Meter","Hours run","L per hour","Should use","Check"].map(h=>(<th key={h} style={th}>{h}</th>))}</tr></thead>
    <tbody>{rows.map(r=>(<tr key={r.month} style={{background:r.check==="more"?"#FFF6F6":""}}>
      <td style={{...tc,fontWeight:600,whiteSpace:"nowrap"}}>{mName(r.month)}{r.partial&&<span style={{fontWeight:400,color:"#8D8D8D"}}> (so far)</span>}</td>
      <td style={tc}>{L(r.used)}</td>
      <td style={{...tc,whiteSpace:"nowrap"}}>{r.m0!=null&&r.m1!=null?`${r.m0.toFixed(2)} → ${r.m1.toFixed(2)}`:"-"}</td>
      <td style={{...tc,whiteSpace:"nowrap"}}>{r.hours!=null?<>about {r.hours.toLocaleString()} h<div style={{fontSize:10,color:"#8D8D8D"}}>{Math.max(0,r.hours-KH_STEP_H).toLocaleString()} to {(r.hours+KH_STEP_H).toLocaleString()} h</div></>:"-"}</td>
      <td style={tc}>{r.rate!=null?r.rate.toFixed(1):"-"}</td>
      <td style={{...tc,whiteSpace:"nowrap"}}>{r.usual!=null&&r.hours!=null?<>{Math.round(r.lo).toLocaleString()} to {L(r.hi)}<div style={{fontSize:10,color:"#8D8D8D"}}>at its usual {r.usual.toFixed(1)} L an hour</div></>:"-"}</td>
      <td style={tc}>{pill(r)}</td></tr>))}</tbody></table></div>}
  </div>);
}

// Generators -> one generator: its hour meter was repaired / replaced / reset.
// Managers record the new figure and why; the reading that opens on it can't be
// undone by deleting the record, so a used one can only have its figure corrected.
function MeterChangesCard({gen,changes,setChanges,readings,setGenerators,canEdit}){
  const [form,setForm]=useState(null);   // {id?, date, reading, reason}
  const [saving,setSaving]=useState(false);const [msg,setMsg]=useState("");
  const u=isKhGen(gen)?" Kh":" h";const sc=meterScaleOf(gen);
  const mine=(changes||[]).filter(c=>c.generatorId===gen.id).sort((a,b)=>b.date.localeCompare(a.date));
  const rs=(readings||[]).filter(r=>r.generatorId===gen.id).sort((a,b)=>b.date.localeCompare(a.date));
  const last=rs[0]||null;const lastMeter=rs.find(r=>r.genHoursClosing!=null)||null;
  const addDay=(d,n)=>{const x=new Date(d+"T00:00:00Z");x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10);};
  const today=ngDate(Date.now());const minDate=last?addDay(last.date,1):"";const maxDate=minDate>today?minDate:today;
  const usedBy=c=>rs.some(r=>r.date>=c.date);
  const open=c=>{setMsg("");setForm(c?{id:c.id,date:c.date,reading:String(c.newReading),reason:c.reason,old:c.oldReading}:{date:maxDate,reading:"",reason:"",old:lastMeter?lastMeter.genHoursClosing:null});};
  const val=form&&form.reading!==""&&!isNaN(parseFloat(form.reading))?parseFloat(form.reading):null;
  const jump=(val!=null&&form.old!=null)?Math.round((val-form.old)*100)/100:null;
  const save=async()=>{
    if(val==null||val<0){setMsg("Type what the hour meter shows now.");return;}
    if(!form.date||(!form.id&&((minDate&&form.date<minDate)||form.date>maxDate))){setMsg(last&&form.date<minDate?`${gen.name} already has a reading for ${last.date}. The change must start after it (${minDate} or later).`:"Pick the day the new figure starts from (not a future day).");return;}
    if(form.reason.trim().length<3){setMsg("Say why the meter changed (e.g. panel replaced by the service engineer).");return;}
    if(!form.id&&mine.some(c=>c.date===form.date)){setMsg("A meter change is already recorded for that day - use Change on it below.");return;}
    // a small step forward is just the generator running: recording it as a change would hide those hours
    if(!form.id&&jump!=null&&jump>=0&&lastMeter){const days=Math.max(1,Math.round((new Date(form.date)-new Date(lastMeter.date))/864e5));
      if(jump*sc<=24*days&&!confirm(`${val.toLocaleString()} is only ${(Math.round(jump*sc*100)/100).toLocaleString()} hours more than the last logged ${form.old.toLocaleString()} (${lastMeter.date}). That could just be normal running.\n\nIf you record it as a meter change, those hours will NOT be counted as running.\n\nIs the meter really changed?`))return;}
    setSaving(true);setMsg("");
    try{
      if(form.id){const row=await db.updateMeterChange(form.id,{new_reading:val,reason:form.reason.trim()});setChanges(prev=>prev.map(c=>c.id===form.id?toMC(row):c));}
      else{const row=await db.addMeterChange({generator_id:gen.id,date:form.date,old_reading:form.old,new_reading:val,reason:form.reason.trim()});if(!row)throw new Error("it was not saved");setChanges(prev=>[...prev,toMC(row)]);}
      // the figure shown for the generator, unless a later reading already set it
      if(!rs.some(r=>r.date>=form.date)&&gen.hrs!==val){try{await db.updateGenerator(gen.id,{hrs:val});setGenerators(prev=>prev.map(g=>g.id===gen.id?{...g,hrs:val}:g));}catch(e){console.error("Run hours after a meter change:",e);}}
      setForm(null);
    }catch(e){setMsg("Error: "+e.message);}
    setSaving(false);};
  const remove=async c=>{if(!confirm(`Delete the meter change of ${c.date} (${c.oldReading!=null?c.oldReading.toLocaleString():"?"} to ${c.newReading.toLocaleString()})?\n\nThe next reading will open at the last logged closing again.`))return;
    try{await db.deleteMeterChange(c.id);setChanges(prev=>prev.filter(x=>x.id!==c.id));}catch(e){alert("Error: "+e.message);}};
  if(!canEdit&&!mine.length)return null;
  const small={padding:"4px 10px",borderRadius:6,border:"1px solid #E0E0E0",background:"#fff",fontSize:11,fontWeight:600,cursor:"pointer"};
  return(<div style={{marginTop:14,background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",padding:18}}>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:10,flexWrap:"wrap"}}>
      <div><h4 style={{fontSize:13,fontWeight:700,margin:0}}>Hour meter changes</h4><div style={{fontSize:11.5,color:"#8D8D8D",marginTop:2}}>Use this when the panel was repaired, replaced or reset and shows another figure. The jump is not counted as hours run.</div></div>
      {canEdit&&<button onClick={()=>open(null)} style={{display:"flex",alignItems:"center",gap:5,padding:"9px 16px",borderRadius:9,background:"#fff",color:"#B45309",border:"1.5px solid #FFB784",fontSize:12,fontWeight:600,cursor:"pointer"}}><Gauge size={14}/>Meter changed</button>}
    </div>
    {mine.length>0&&<div style={{overflow:"auto",marginTop:10}}><table style={{width:"100%",borderCollapse:"collapse",minWidth:520}}><thead><tr style={{background:"#F4F4F4"}}>{["From","Last logged","New figure","Why",canEdit?"Actions":null].filter(Boolean).map(h=>(<th key={h} style={th}>{h}</th>))}</tr></thead>
      <tbody>{mine.map(c=>(<tr key={c.id}><td style={{...tc,whiteSpace:"nowrap"}}>{fmtDayLabel(c.date)} {c.date.slice(0,4)}</td><td style={tc}>{c.oldReading!=null?c.oldReading.toLocaleString()+u:"-"}</td><td style={{...tc,fontWeight:700}}>{c.newReading.toLocaleString()+u}</td><td style={tc}>{c.reason}</td>
        {canEdit&&<td style={{...tc,whiteSpace:"nowrap"}}><button onClick={()=>open(c)} style={{...small,color:"#525252",marginRight:6}}>Change</button>{!usedBy(c)&&<button onClick={()=>remove(c)} style={{...small,color:"#DA1E28"}}>Delete</button>}</td>}</tr>))}</tbody></table></div>}
    {form&&<Modal title={form.id?"Correct the meter change":"Hour meter changed"} onClose={()=>setForm(null)}>
      <div style={{padding:"10px 12px",background:"#F4F4F4",borderRadius:8,fontSize:12.5,marginBottom:14}}>{gen.name}: last logged closing <b>{form.old!=null?form.old.toLocaleString()+u:"none"}</b>{!form.id&&lastMeter?` on ${fmtDayLabel(lastMeter.date)}`:""}</div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
        <Field label="New figure starts from *"><input style={inp} type="date" value={form.date} min={minDate||undefined} max={maxDate} disabled={!!form.id} onChange={e=>setForm({...form,date:e.target.value})}/></Field>
        <Field label="What the meter shows *"><input style={inp} type="number" step="any" min="0" placeholder="e.g. 2357.5" value={form.reading} onChange={e=>setForm({...form,reading:e.target.value})}/></Field>
      </div>
      <div style={{fontSize:11,color:"#8D8D8D",marginTop:-6,marginBottom:10}}>Type the figure as it stood at the start of that day, copied from the panel{isKhGen(gen)?" (this panel counts in thousands of hours)":""}.</div>
      <Field label="Why did it change? *"><input style={inp} placeholder="e.g. Panel faulty, repaired by the service engineer" value={form.reason} onChange={e=>setForm({...form,reason:e.target.value})}/></Field>
      {jump!=null&&<div style={{padding:"10px 12px",borderRadius:8,background:"#FFF8E1",color:"#7A4F00",fontSize:12.5,lineHeight:1.5}}>The next reading from {form.date?fmtDayLabel(form.date):"that day"} will open at <b>{val.toLocaleString()+u}</b>. The {jump<0?"drop":"jump"} of {Math.abs(jump).toLocaleString()+u} will <b>not</b> count as hours run or diesel used.</div>}
      {form.id&&rs.some(r=>r.date>=form.date)&&<div style={{marginTop:8,padding:"10px 12px",borderRadius:8,background:"#EDF5FF",color:"#0043CE",fontSize:12.5,lineHeight:1.5}}>A reading was already saved on this figure. To update it too, open that day in the Diesel Log and press Update.</div>}
      {msg&&<div style={{marginTop:10,padding:10,borderRadius:8,background:"#FFF1F1",color:"#DA1E28",fontSize:12.5}}>{msg}</div>}
      <div style={{display:"flex",gap:10,justifyContent:"flex-end",marginTop:14}}><button onClick={()=>setForm(null)} style={{padding:"9px 20px",borderRadius:8,border:"1.5px solid #E0E0E0",background:"#fff",color:"#525252",fontSize:13,fontWeight:600,cursor:"pointer"}}>Cancel</button><button onClick={save} disabled={saving} style={{padding:"9px 20px",borderRadius:8,border:"none",background:saving?"#C6C6C6":P,color:"#fff",fontSize:13,fontWeight:600,cursor:saving?"not-allowed":"pointer"}}>{saving?"Saving...":"Save"}</button></div>
    </Modal>}
  </div>);
}
function GenPage({generators,setGenerators,locations,fuelLogs,canEdit,odoLog,setOdoLog,dieselReadings,meterChanges,setMeterChanges,meterChangesReady,isSuper}){
  const [sel,setSel]=useState(null);const [filt,setFilt]=useState("All");const [showAdd,setShowAdd]=useState(false);const [showSnap,setShowSnap]=useState(false);const [editG,setEditG]=useState(null);const [showHrs,setShowHrs]=useState(false);const [hrsVal,setHrsVal]=useState("");const [hrsDate,setHrsDate]=useState("2026-02-27");
  const defForm={name:"",brand:"",cap:"",status:"Active",hrs:"0",loc:locations[0]||"",nextSvc:"",costHr:"",tank:"",assigned:""};
  const [form,setForm]=useState(defForm);
  // Show ALL generators (was previously filtered to only those with a location set,
  // which hid imported generators that had empty loc fields).
  const assigned=generators;const list=filt==="All"?assigned:assigned.filter(g=>g.status===filt);
  const meterUnitReady=generators.some(g=>g.meterUnit!=null);   // generators.meter_unit exists (20261104_meter_kh.sql)
  const hrsTxt=g=>isKhGen(g)?`${(g.hrs||0).toFixed(2)} Kh (about ${Math.round((g.hrs||0)*meterScaleOf(g)).toLocaleString()} hrs)`:`${(g.hrs||0).toLocaleString()} hrs`;
  const handleSave=async()=>{try{if(editG){const up=fromG({...form,hrs:parseFloat(form.hrs)||0,costHr:parseInt(form.costHr)||0,tank:parseInt(form.tank)||0,id:editG});await db.updateGenerator(editG,up);setGenerators(generators.map(g=>g.id===editG?{...g,...form,hrs:parseFloat(form.hrs)||0,costHr:parseInt(form.costHr)||0,tank:parseInt(form.tank)||0}:g));setEditG(null);}else{const nid=(typeof crypto!=="undefined"&&crypto.randomUUID)?crypto.randomUUID():`G-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2,7).toUpperCase()}`;const ng=fromG({id:nid,...form,hrs:parseFloat(form.hrs)||0,costHr:parseInt(form.costHr)||0,tank:parseInt(form.tank)||0});const saved=await db.addGenerator(ng);if(saved){setGenerators(prev=>[...prev,toG(saved)]);}else{const all=await db.getGenerators();setGenerators(all.map(toG));}}setShowAdd(false);setForm(defForm);}catch(e){alert("Error: "+e.message);}};
  const handleDelete=async(id)=>{if(confirm("Delete this generator?")){try{await db.deleteGenerator(id);setGenerators(generators.filter(g=>g.id!==id));if(sel===id)setSel(null);}catch(e){alert("Error: "+e.message);}}};
  const startEdit=(g)=>{setForm({name:g.name,brand:g.brand||"",cap:g.cap||"",status:g.status,hrs:String(g.hrs||0),loc:g.loc||"",nextSvc:g.nextSvc||"",costHr:String(g.costHr||""),tank:String(g.tank||""),assigned:g.assigned||"",assetType:g.assetType,fuelType:g.fuelType||"",svcCostLife:g.svcCostLife||0,fuelCostLife:g.fuelCostLife||0,meterUnit:g.meterUnit});setEditG(g.id);setShowAdd(true);};
  const addHrsReading=async(gid)=>{const val=parseFloat(hrsVal);if(!val)return;try{const saved=await db.addOdoLog({asset:gid,reading:val,date:hrsDate,type:"manual"});setOdoLog([...odoLog,toOdo(saved)]);await db.updateGenerator(gid,{hrs:val});setGenerators(generators.map(g=>g.id===gid?{...g,hrs:val}:g));setShowHrs(false);setHrsVal("");}catch(e){alert("Error: "+e.message);}};
  const gHrsHistory=(gid)=>odoLog.filter(o=>o.asset===gid).sort((a,b)=>b.date.localeCompare(a.date));
  if(sel){const g=generators.find(x=>x.id===sel);if(!g){setSel(null);return null;}const hrsHist=gHrsHistory(g.id);
    const aReadings=(dieselReadings||[]).filter(r=>r.generatorId===g.id).sort((a,b)=>b.date.localeCompare(a.date));
    const isOvenAsset=g.assetType==="oven";
    const tBatches=aReadings.reduce((s,r)=>s+(r.batchesProduced||0),0);
    const tPans=aReadings.reduce((s,r)=>s+(r.pansFired||0),0);
    const tConsumed=aReadings.reduce((s,r)=>s+(r.usedL||0),0);
    return(<div><div style={{display:"flex",justifyContent:"space-between",marginBottom:16}}><button onClick={()=>setSel(null)} style={{display:"flex",alignItems:"center",gap:4,background:"none",border:"none",cursor:"pointer",color:P,fontSize:13,fontWeight:600}}><ChevronLeft size={16}/> Back</button>{canEdit&&<div style={{display:"flex",gap:6}}><button onClick={()=>{startEdit(g);setSel(null);}} style={{display:"flex",alignItems:"center",gap:4,padding:"7px 14px",borderRadius:8,border:"1.5px solid #E0E0E0",background:"#fff",fontSize:12,fontWeight:600,cursor:"pointer",color:"#525252"}}><Pencil size={13}/>Edit</button><button onClick={()=>handleDelete(g.id)} style={{display:"flex",alignItems:"center",gap:4,padding:"7px 14px",borderRadius:8,border:"1.5px solid #E0E0E0",background:"#fff",fontSize:12,fontWeight:600,cursor:"pointer",color:"#DA1E28"}}><Trash2 size={13}/>Delete</button></div>}</div><div style={{background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",overflow:"hidden"}}><div style={{background:"linear-gradient(135deg,#1a1a2e,#0f3460)",padding:"22px 26px",color:"#fff"}}><h2 style={{fontSize:18,fontWeight:700,margin:0}}>{g.name}</h2><div style={{fontSize:12,color:"rgba(255,255,255,0.6)",marginTop:2}}>{g.id} - {g.brand} - {g.cap}</div></div><div style={{padding:22,display:"grid",gridTemplateColumns:window.innerWidth<768?"1fr 1fr":"1fr 1fr 1fr",gap:14}}>{(isOvenAsset
      ?[["Total Batches",tBatches?tBatches.toLocaleString():"-"],...(tPans?[["Total Pans Fired",tPans.toLocaleString()]]:[]),[tPans?"Avg L per batch/pan":"Avg L/Batch",(tBatches+tPans>0&&tConsumed>0)?(tConsumed/(tBatches+tPans)).toFixed(2)+" L":"-"],["Total Consumed",tConsumed?tConsumed.toLocaleString()+" L":"-"],["Location",g.loc||"-"],["Readings",aReadings.length||"-"],["Last Reading",aReadings[0]?.date||"-"],["Tank",g.tank?`${g.tank} L`:"-"],["Capacity",g.cap||"-"],["Assigned",g.assigned||"-"]]
      :[["Run Hours",hrsTxt(g)],["Cost/Hour",g.costHr?fmt(g.costHr):"-"],["Capacity",g.cap||"-"],["Location",g.loc||"-"],["Fuel Type",g.fuelType||"-"],["Assigned",g.assigned||"-"],["Tank",g.tank?`${g.tank} L`:"-"],["Next Service",g.nextSvc||"-"],["Fuel Costs (Life)",g.fuelCostLife?fmt(g.fuelCostLife):"-"],["Service Costs (Life)",g.svcCostLife?fmt(g.svcCostLife):"-"]]
    ).map(([l,val])=>(<div key={l}><div style={{fontSize:11,color:"#8D8D8D"}}>{l}</div><div style={{fontSize:14,fontWeight:600,marginTop:2}}>{val}</div></div>))}</div></div>
    {aReadings.length>0&&<div style={{marginTop:14,background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",padding:18}}>
      <h4 style={{fontSize:13,fontWeight:700,marginBottom:10}}>Recent Diesel Readings ({aReadings.length})</h4>
      <div style={{overflow:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",minWidth:isOvenAsset?480:560}}><thead><tr style={{background:"#F4F4F4"}}>{(isOvenAsset?["Date","Batches","Pans","Consumed (L)","Level (L)","L per batch/pan"]:["Date","Open Hrs","Close Hrs","Hours Run","Consumed (L)","Level (L)","Flag"]).map(h=>(<th key={h} style={th}>{h}</th>))}</tr></thead>
      <tbody>{aReadings.slice(0,14).map(r=>(isOvenAsset
        ?<tr key={r.id} style={{borderBottom:"1px solid #F4F4F4"}}><td style={tc}>{r.date}</td><td style={{...tc,fontWeight:600,color:"#8B5CF6"}}>{r.batchesProduced!=null?r.batchesProduced.toLocaleString():"-"}</td><td style={{...tc,color:"#8B5CF6"}}>{r.pansFired!=null?r.pansFired.toLocaleString():"-"}</td><td style={tc}>{r.usedL!=null?r.usedL.toLocaleString():"-"}</td><td style={tc}>{r.dieselLevelActual!=null?r.dieselLevelActual.toLocaleString():"-"}</td><td style={{...tc,fontWeight:600}}>{(ovenUnits(r)>0&&r.usedL>0)?(r.usedL/ovenUnits(r)).toFixed(2):"-"}</td></tr>
        :<tr key={r.id} style={{borderBottom:"1px solid #F4F4F4",background:r.discrepancyFlag?"#FFF6F6":""}}><td style={tc}>{r.date}</td><td style={tc}>{r.genHoursOpening!=null?r.genHoursOpening.toLocaleString()+(r.meterKh?" Kh":""):"-"}<MeterChangedTag r={r}/></td><td style={tc}>{r.genHoursClosing!=null?r.genHoursClosing.toLocaleString()+(r.meterKh?" Kh":""):"-"}</td><td style={{...tc,fontWeight:600}}>{r.hoursRun?(r.meterKh?<span title="This meter moves in 10-hour steps">~{Math.round(r.hoursRun)}</span>:r.hoursRun.toFixed(1)):"-"}</td><td style={tc}>{r.usedL!=null?r.usedL.toLocaleString():"-"}</td><td style={tc}>{r.dieselLevelActual!=null?r.dieselLevelActual.toLocaleString():"-"}</td><td style={tc}>{r.discrepancyFlag?<AlertTriangle size={13} color="#DA1E28"/>:"-"}</td></tr>
      ))}</tbody></table></div>
      {aReadings.length>14&&<div style={{fontSize:11,color:"#8D8D8D",marginTop:6}}>Showing latest 14 — full history in Diesel Management → readings (filter: {g.name})</div>}
    </div>}{!isOvenAsset&&meterChangesReady&&<MeterChangesCard key={g.id} gen={g} changes={meterChanges} setChanges={setMeterChanges} readings={dieselReadings} setGenerators={setGenerators} canEdit={canEdit}/>}{!isOvenAsset&&!meterChangesReady&&isSuper&&<div style={{marginTop:14,padding:"10px 14px",borderRadius:10,background:"#FFF8E1",color:"#7A4F00",fontSize:12}}>Recording a changed hour meter needs a one-time database update: run <b>supabase/migrations/20261216_meter_changes.sql</b> in the Supabase SQL editor, then refresh.</div>}{isKhGen(g)&&<div style={{marginTop:14}}><KhMonthlyCard gen={g} readings={dieselReadings}/></div>}{canEdit&&!isOvenAsset&&<div style={{marginTop:14}}><button onClick={()=>setShowHrs(true)} style={{display:"flex",alignItems:"center",gap:5,padding:"9px 16px",borderRadius:9,background:P,color:"#fff",border:"none",fontSize:12,fontWeight:600,cursor:"pointer"}}><Clock size={14}/>Update Run Hours</button></div>}{showHrs&&(<Modal title="Update Run Hours" onClose={()=>setShowHrs(false)}><div style={{padding:"10px 0 6px",background:"#F4F4F4",borderRadius:8,textAlign:"center",marginBottom:14}}><div style={{fontSize:11,color:"#8D8D8D"}}>Current Hours</div><div style={{fontSize:20,fontWeight:700}}>{(g.hrs||0).toLocaleString()} hrs</div></div><div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}><Field label="New Hours *"><input style={inp} type="number" placeholder="e.g. 4900" value={hrsVal} onChange={e=>setHrsVal(e.target.value)}/></Field><Field label="Date"><input style={inp} type="date" value={hrsDate} onChange={e=>setHrsDate(e.target.value)}/></Field></div><div style={{display:"flex",gap:10,justifyContent:"flex-end",marginTop:8}}><button onClick={()=>setShowHrs(false)} style={{padding:"9px 20px",borderRadius:8,border:"1.5px solid #E0E0E0",background:"#fff",color:"#525252",fontSize:13,fontWeight:600,cursor:"pointer"}}>Cancel</button><button onClick={()=>addHrsReading(g.id)} disabled={!hrsVal} style={{padding:"9px 20px",borderRadius:8,border:"none",background:hrsVal?P:"#C6C6C6",color:"#fff",fontSize:13,fontWeight:600,cursor:hrsVal?"pointer":"not-allowed"}}><Save size={14}/> Save</button></div></Modal>)}{(()=>{const gFuel=fuelLogs?fuelLogs.filter(f=>f.asset===g.id&&f.isGen):[];return gFuel.length>0?(<div style={{marginTop:14,background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",padding:18}}><h4 style={{fontSize:13,fontWeight:700,marginBottom:10}}>Fuel History ({gFuel.length})</h4><table style={{width:"100%",borderCollapse:"collapse"}}><thead><tr style={{background:"#F4F4F4"}}>{["Date","Litres","Cost","Reading","Station"].map(h=>(<th key={h} style={th}>{h}</th>))}</tr></thead><tbody>{gFuel.slice(0,10).map(f=>(<tr key={f.id}><td style={tc}>{f.date}</td><td style={tc}>{f.litres} L</td><td style={{...tc,fontWeight:600}}>{fmt(f.cost)}</td><td style={tc}>{f.reading?.toLocaleString()||"-"} hrs</td><td style={tc}>{f.station||"-"}</td></tr>))}</tbody></table>{gFuel.length>10&&<div style={{fontSize:11,color:"#8D8D8D",marginTop:4}}>{gFuel.length-10} more entries...</div>}</div>):null;})()}
{hrsHist.length>0&&<div style={{marginTop:14,background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",padding:18}}><h4 style={{fontSize:13,fontWeight:700,marginBottom:10}}>Run Hours History</h4><table style={{width:"100%",borderCollapse:"collapse"}}><thead><tr style={{background:"#F4F4F4"}}>{["Date","Reading","Source"].map(h=>(<th key={h} style={th}>{h}</th>))}</tr></thead><tbody>{hrsHist.map(o=>(<tr key={o.id}><td style={tc}>{o.date}</td><td style={{...tc,fontWeight:600}}>{o.reading.toLocaleString()} hrs</td><td style={tc}><span style={{fontSize:11,padding:"2px 8px",borderRadius:4,background:o.type==="fuel"?"#D0E2FF":"#F4F4F4",color:o.type==="fuel"?P:"#525252",fontWeight:600}}>{o.type==="fuel"?"Fuel Log":"Manual"}</span></td></tr>))}</tbody></table></div>}</div>);}
  return(<div style={{display:"flex",flexDirection:"column",gap:14}}>
    <div style={{display:"grid",gridTemplateColumns:window.innerWidth<768?"1fr 1fr":"repeat(3,1fr)",gap:14}}><Kpi icon={Zap} label="Active" value={`${assigned.filter(g=>g.status==="Active").length}/${assigned.length}`}/><Kpi icon={Gauge} label="Total Run Hours" value={Math.round(assigned.reduce((s,g)=>s+(g.hrs||0)*meterScaleOf(g),0)).toLocaleString()}/><Kpi icon={Clock} label="In Maintenance" value={assigned.filter(g=>g.status==="In Maintenance").length} accent="#FF832B"/></div>
    <div style={{display:"flex",justifyContent:"space-between"}}><div style={{display:"flex",gap:6}}>{["All","Active","In Maintenance","Standby"].map(s=>(<button key={s} onClick={()=>setFilt(s)} style={{padding:"6px 14px",borderRadius:7,border:filt===s?`1.5px solid ${P}`:"1.5px solid #E0E0E0",background:filt===s?"#D0E2FF":"#fff",color:filt===s?P:"#525252",fontSize:12,fontWeight:600,cursor:"pointer"}}>{s} ({s==="All"?assigned.length:assigned.filter(g=>g.status===s).length})</button>))}</div>{canEdit&&<div style={{display:"flex",gap:6}}><button onClick={()=>setShowSnap(true)} style={{display:"flex",alignItems:"center",gap:5,padding:"8px 14px",borderRadius:9,border:"1.5px solid "+P,background:"#D0E2FF",color:P,fontSize:12,fontWeight:600,cursor:"pointer"}}><Camera size={14}/>Snap Reading</button><button onClick={()=>{setEditG(null);setForm(defForm);setShowAdd(true);}} style={{display:"flex",alignItems:"center",gap:5,padding:"8px 16px",borderRadius:9,background:P,color:"#fff",border:"none",fontSize:12,fontWeight:600,cursor:"pointer"}}><Plus size={15}/>Add Generator</button></div>}</div>
    <div style={{background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",overflow:"hidden"}}><table style={{width:"100%",borderCollapse:"collapse"}}><thead><tr style={{background:"#F4F4F4"}}>{["Generator","Capacity","Status","Location","Run Hours","Cost/Hr",canEdit?"Actions":""].filter(Boolean).map(h=>(<th key={h} style={th}>{h}</th>))}</tr></thead><tbody>{list.map(g=>(<tr key={g.id} style={{cursor:"pointer"}} onMouseEnter={e=>e.currentTarget.style.background="#F8FAFF"} onMouseLeave={e=>e.currentTarget.style.background=""}><td style={tc} onClick={()=>setSel(g.id)}><div style={{display:"flex",alignItems:"center",gap:8}}><span>{g.assetType==="oven"?"🔥":"⚡"}</span><div><div style={{fontWeight:600,display:"flex",alignItems:"center",gap:6}}>{g.name}{g.assetType==="oven"&&<span style={{fontSize:9,fontWeight:700,padding:"2px 7px",borderRadius:4,background:"#EDE7F6",color:"#8B5CF6"}}>OVEN</span>}</div><div style={{fontSize:11,color:"#8D8D8D"}}>{g.id}</div></div></div></td><td style={tc} onClick={()=>setSel(g.id)}>{g.cap||"-"}</td><td style={tc} onClick={()=>setSel(g.id)}><Badge label={g.status}/></td><td style={tc} onClick={()=>setSel(g.id)}>{g.loc?g.loc:<span style={{fontSize:11,fontWeight:600,padding:"2px 8px",borderRadius:4,background:"#FFF3E0",color:"#E65100"}}>Unassigned</span>}</td><td style={tc} onClick={()=>setSel(g.id)}>{hrsTxt(g)}</td><td style={tc} onClick={()=>setSel(g.id)}>{g.costHr?fmt(g.costHr):"-"}</td>{canEdit&&<td style={tc}><div style={{display:"flex",gap:4}}><button onClick={(e)=>{e.stopPropagation();startEdit(g);}} style={{padding:"4px 8px",borderRadius:5,border:"1px solid #E0E0E0",background:"#fff",cursor:"pointer"}}><Pencil size={12} color="#525252"/></button><button onClick={(e)=>{e.stopPropagation();handleDelete(g.id);}} style={{padding:"4px 8px",borderRadius:5,border:"1px solid #E0E0E0",background:"#fff",cursor:"pointer"}}><Trash2 size={12} color="#DA1E28"/></button></div></td>}</tr>))}</tbody></table></div>
    {showSnap&&(<div style={{position:"fixed",inset:0,background:"#F7F8FC",zIndex:1000,overflow:"auto",padding:isMob()?"16px":"30px 40px"}}><div style={{maxWidth:600,margin:"0 auto"}}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}><h2 style={{fontSize:18,fontWeight:700,margin:0}}>Snap Meter Reading</h2><button onClick={()=>setShowSnap(false)} style={{display:"flex",alignItems:"center",gap:5,padding:"8px 16px",borderRadius:8,border:"1.5px solid #E0E0E0",background:"#fff",fontSize:12,fontWeight:600,cursor:"pointer",color:"#525252"}}><X size={14}/>Close</button></div><MeterSnap generators={generators} setGenerators={setGenerators} odoLog={odoLog} setOdoLog={setOdoLog} embedded/></div></div>)}
        {showAdd&&(<Modal title={editG?"Edit Generator":"Add New Generator"} onClose={()=>{setShowAdd(false);setEditG(null);}}><Field label="Name *"><input style={inp} placeholder="e.g. Caterpillar C15 500kVA" value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></Field><div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}><Field label="Brand"><input style={inp} placeholder="Caterpillar" value={form.brand} onChange={e=>setForm({...form,brand:e.target.value})}/></Field><Field label="Capacity"><input style={inp} placeholder="500 kVA" value={form.cap} onChange={e=>setForm({...form,cap:e.target.value})}/></Field></div><div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}><Field label="Status"><select style={inp} value={form.status} onChange={e=>setForm({...form,status:e.target.value})}><option>Active</option><option>In Maintenance</option><option>Standby</option></select></Field><Field label="Run Hours"><input style={inp} type="number" step="any" value={form.hrs} onChange={e=>setForm({...form,hrs:e.target.value})}/></Field></div>{meterUnitReady&&form.assetType!=="oven"&&<Field label="Hour meter counts in"><select style={inp} value={form.meterUnit||"h"} onChange={e=>setForm({...form,meterUnit:e.target.value})}><option value="h">Hours (e.g. 3,529.2)</option><option value="kh">Thousands of hours, Kh (e.g. 15.79)</option></select>{form.meterUnit==="kh"&&<div style={{fontSize:11,color:"#8D8D8D",marginTop:3}}>Staff type what the panel shows. It moves every 10 hours of running, so this generator is checked month by month, not day by day.</div>}</Field>}<div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}><Field label="Cost/Hour"><input style={inp} type="number" placeholder="3200" value={form.costHr} onChange={e=>setForm({...form,costHr:e.target.value})}/></Field><Field label="Tank (L)"><input style={inp} type="number" placeholder="1000" value={form.tank} onChange={e=>setForm({...form,tank:e.target.value})}/></Field></div><div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}><Field label="Location"><select style={inp} value={form.loc} onChange={e=>setForm({...form,loc:e.target.value})}><option value="">-- Select Location --</option>{locations.map(l=>(<option key={l}>{l}</option>))}</select></Field><Field label="Next Service"><input style={inp} type="date" value={form.nextSvc} onChange={e=>setForm({...form,nextSvc:e.target.value})}/></Field></div><Field label="Assigned To"><input style={inp} placeholder="e.g. Main Office" value={form.assigned} onChange={e=>setForm({...form,assigned:e.target.value})}/></Field><div style={{display:"flex",gap:10,justifyContent:"flex-end",marginTop:8}}><button onClick={()=>{setShowAdd(false);setEditG(null);}} style={{padding:"9px 20px",borderRadius:8,border:"1.5px solid #E0E0E0",background:"#fff",color:"#525252",fontSize:13,fontWeight:600,cursor:"pointer"}}>Cancel</button><button onClick={handleSave} disabled={!form.name} style={{display:"flex",alignItems:"center",gap:6,padding:"9px 20px",borderRadius:8,border:"none",background:form.name?P:"#C6C6C6",color:"#fff",fontSize:13,fontWeight:600,cursor:form.name?"pointer":"not-allowed"}}><Save size={14}/>{editG?"Update":"Save"}</button></div></Modal>)}
  </div>);
}


function DriversPage({drivers,setDrivers,canEdit}){
  const [showAdd,setShowAdd]=useState(false);const [editD,setEditD]=useState(null);
  const defForm={name:"",license:"Class C",status:"On Duty",phone:"+234 "};
  const [form,setForm]=useState(defForm);
  const handleSave=async()=>{try{if(editD){await db.updateDriver(editD,{name:form.name,license:form.license,status:form.status,phone:form.phone});setDrivers(drivers.map(d=>d.id===editD?{...d,name:form.name,license:form.license,status:form.status,phone:form.phone}:d));setEditD(null);}else{const nid=`D-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2,5).toUpperCase()}`;const saved=await db.addDriver({id:nid,name:form.name,license:form.license,status:form.status,phone:form.phone,trips:0,rating:0,violations:0,certs:[]});if(saved){setDrivers(prev=>[...prev,saved]);}else{const all=await db.getDrivers();setDrivers(all);}}setShowAdd(false);setForm(defForm);}catch(e){alert("Error: "+e.message);}};
  const handleDelete=async(id)=>{if(confirm("Delete this driver?")){try{await db.deleteDriver(id);setDrivers(drivers.filter(d=>d.id!==id));}catch(e){alert("Error: "+e.message);}}};
  const startEdit=(d)=>{setForm({name:d.name,license:d.license||"Class C",status:d.status,phone:d.phone||""});setEditD(d.id);setShowAdd(true);};
  return(<div style={{display:"flex",flexDirection:"column",gap:14}}>
    <div style={{display:"flex",justifyContent:"flex-end"}}>{canEdit&&<button onClick={()=>{setEditD(null);setForm(defForm);setShowAdd(true);}} style={{display:"flex",alignItems:"center",gap:5,padding:"8px 16px",borderRadius:9,background:P,color:"#fff",border:"none",fontSize:12,fontWeight:600,cursor:"pointer"}}><Plus size={15}/>Add Driver</button>}</div>
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(280px,1fr))",gap:14}}>{drivers.map(d=>(<div key={d.id} style={{background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",padding:18}}><div style={{display:"flex",alignItems:"center",gap:12,marginBottom:12}}><div style={{width:42,height:42,borderRadius:"50%",background:`linear-gradient(135deg,${P},#6929C4)`,display:"flex",alignItems:"center",justifyContent:"center",color:"#fff",fontSize:14,fontWeight:700}}>{d.name.split(" ").map(w=>w[0]).join("")}</div><div style={{flex:1}}><div style={{fontWeight:700,fontSize:14}}>{d.name}</div><div style={{fontSize:11,color:"#8D8D8D"}}>{d.id} - {d.license}</div></div><Badge label={d.status}/></div><div style={{fontSize:12,color:"#525252",marginBottom:8}}>{d.phone||"-"}</div><div style={{display:"flex",gap:14,marginBottom:10}}>{[["Trips",d.trips||0],["Rating",(d.rating||0)+"/5"],["Violations",d.violations||0]].map(([l,v])=>(<div key={l}><div style={{fontSize:10,color:"#8D8D8D"}}>{l}</div><div style={{fontSize:14,fontWeight:700}}>{v}</div></div>))}</div>{d.certs&&d.certs.length>0&&<div style={{display:"flex",gap:4,flexWrap:"wrap",marginBottom:8}}>{d.certs.map(c=>(<span key={c} style={{fontSize:10,padding:"2px 8px",borderRadius:4,background:"#D0E2FF",color:P,fontWeight:600}}>{c}</span>))}</div>}{canEdit&&<div style={{display:"flex",gap:6,borderTop:"1px solid #F4F4F4",paddingTop:10}}><button onClick={()=>startEdit(d)} style={{display:"flex",alignItems:"center",gap:4,padding:"5px 10px",borderRadius:6,border:"1px solid #E0E0E0",background:"#fff",fontSize:11,fontWeight:600,cursor:"pointer",color:"#525252"}}><Pencil size={11}/>Edit</button><button onClick={()=>handleDelete(d.id)} style={{display:"flex",alignItems:"center",gap:4,padding:"5px 10px",borderRadius:6,border:"1px solid #E0E0E0",background:"#fff",fontSize:11,fontWeight:600,cursor:"pointer",color:"#DA1E28"}}><Trash2 size={11}/>Delete</button></div>}</div>))}</div>
    {showAdd&&(<Modal title={editD?"Edit Driver":"Add New Driver"} onClose={()=>{setShowAdd(false);setEditD(null);}}><Field label="Full Name *"><input style={inp} placeholder="e.g. Chinedu Okafor" value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></Field><div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}><Field label="License Class"><select style={inp} value={form.license} onChange={e=>setForm({...form,license:e.target.value})}><option>Class C</option><option>Class D</option><option>Class E</option></select></Field><Field label="Status"><select style={inp} value={form.status} onChange={e=>setForm({...form,status:e.target.value})}><option>On Duty</option><option>Off Duty</option></select></Field></div><Field label="Phone"><input style={inp} placeholder="+234 xxx xxx xxxx" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/></Field><div style={{display:"flex",gap:10,justifyContent:"flex-end",marginTop:8}}><button onClick={()=>{setShowAdd(false);setEditD(null);}} style={{padding:"9px 20px",borderRadius:8,border:"1.5px solid #E0E0E0",background:"#fff",color:"#525252",fontSize:13,fontWeight:600,cursor:"pointer"}}>Cancel</button><button onClick={handleSave} disabled={!form.name} style={{display:"flex",alignItems:"center",gap:6,padding:"9px 20px",borderRadius:8,border:"none",background:form.name?P:"#C6C6C6",color:"#fff",fontSize:13,fontWeight:600,cursor:form.name?"pointer":"not-allowed"}}><Save size={14}/>{editD?"Update":"Save"}</button></div></Modal>)}
  </div>);
}


function WOPage({workOrders,setWorkOrders,vehicles,generators,vendors,canEdit,docUploads}){
  const [filt,setFilt]=useState("All");const [showAdd,setShowAdd]=useState(false);const [editW,setEditW]=useState(null);const [woQ,setWoQ]=useState("");
  const defForm={asset:"",type:"Repair",priority:"Medium",desc:"",assignee:"",due:"",cost:"",isGen:false,invoicePath:""};
  const [form,setForm]=useState(defForm);
  const woQuery=woQ.trim().toLowerCase();
  // Vehicle name, WO id and vendor. `assignee` holds the vendor name.
  const searched=woQuery?workOrders.filter(w=>[w.asset,w.id,w.assignee].some(x=>(x||"").toLowerCase().includes(woQuery))):workOrders;
  const list=filt==="All"?searched:searched.filter(w=>w.status===filt);
  const handleSave=async()=>{try{if(editW){const up=fromWO({...form,id:editW,cost:parseFloat(form.cost)||0,invoicePath:docUploads?(form.invoicePath||""):undefined});await db.updateWorkOrder(editW,up);setWorkOrders(workOrders.map(w=>w.id===editW?{...w,...form,cost:parseFloat(form.cost)||0}:w));setEditW(null);}else{const nid=`WO-${Date.now().toString(36).toUpperCase()}`;const nw=fromWO({id:nid,...form,status:"Open",cost:parseFloat(form.cost)||0,invoicePath:docUploads?(form.invoicePath||""):undefined});const saved=await db.addWorkOrder(nw);if(saved){setWorkOrders(prev=>[...prev,toWO(saved)]);}else{const all=await db.getWorkOrders();setWorkOrders(all.map(toWO));}}setShowAdd(false);setForm(defForm);}catch(e){alert("Error: "+e.message);}};
  const handleDelete=async(id)=>{if(confirm("Delete this work order?")){try{await db.deleteWorkOrder(id);setWorkOrders(workOrders.filter(w=>w.id!==id));}catch(e){alert("Error: "+e.message);}}};
  const startEdit=(w)=>{setForm({asset:w.asset,type:w.type,priority:w.priority,desc:w.desc||"",assignee:w.assignee||"",due:w.due||"",cost:String(w.cost||""),isGen:w.isGen||false,status:w.status,invoicePath:w.invoicePath||""});setEditW(w.id);setShowAdd(true);};
  return(<div style={{display:"flex",flexDirection:"column",gap:14}}>
    <div style={{display:"flex",justifyContent:"space-between",gap:10,flexWrap:"wrap"}}><div style={{display:"flex",gap:6,flexWrap:"wrap",alignItems:"center"}}>{["All","Open","In Progress","Completed"].map(s=>(<button key={s} onClick={()=>setFilt(s)} style={{padding:"6px 14px",borderRadius:7,border:filt===s?`1.5px solid ${P}`:"1.5px solid #E0E0E0",background:filt===s?"#D0E2FF":"#fff",color:filt===s?P:"#525252",fontSize:12,fontWeight:600,cursor:"pointer"}}>{s} ({s==="All"?searched.length:searched.filter(w=>w.status===s).length})</button>))}<div style={{position:"relative",display:"flex",alignItems:"center"}}><Search size={14} color="#8D8D8D" style={{position:"absolute",left:10,pointerEvents:"none"}}/><input value={woQ} onChange={e=>setWoQ(e.target.value)} placeholder="Search vehicle, WO ID or vendor..." style={{...inp,width:250,padding:"6px 28px 6px 30px",fontSize:12}}/>{woQ&&<button onClick={()=>setWoQ("")} title="Clear search" style={{position:"absolute",right:6,background:"none",border:"none",cursor:"pointer",display:"flex",alignItems:"center",padding:2}}><X size={13} color="#8D8D8D"/></button>}</div></div>{canEdit&&<button onClick={()=>{setEditW(null);setForm(defForm);setShowAdd(true);}} style={{display:"flex",alignItems:"center",gap:5,padding:"8px 16px",borderRadius:9,background:P,color:"#fff",border:"none",fontSize:12,fontWeight:600,cursor:"pointer"}}><Plus size={15}/>New Work Order</button>}</div>
    {list.map(wo=>(<div key={wo.id} style={{background:"#fff",borderRadius:12,border:"1px solid #E8ECF1",padding:"14px 18px",display:"flex",justifyContent:"space-between",alignItems:"center"}}><div style={{flex:1}}><div style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}><span style={{fontSize:14,fontWeight:700}}>{wo.asset}</span><span style={{fontSize:11,padding:"2px 8px",borderRadius:4,background:"#F4F4F4",fontWeight:600}}>{wo.type}</span>{wo.isGen&&<span style={{fontSize:10,padding:"2px 6px",borderRadius:4,background:"#E8DAFF",color:"#6929C4",fontWeight:600}}>Gen</span>}<Badge label={wo.priority}/></div><div style={{fontSize:13,color:"#393939",marginTop:4}}>{wo.desc}</div><div style={{fontSize:11,color:"#8D8D8D",marginTop:3}}><span style={{fontWeight:600,color:"#6F6F6F"}}>{wo.id}</span> - {wo.assignee||"Unassigned"} - Due {wo.due||"TBD"}{docUploads&&wo.invoicePath?<span style={{marginLeft:8}}><DocLink path={wo.invoicePath} title="View invoice"/></span>:null}</div></div><div style={{display:"flex",alignItems:"center",gap:12,marginLeft:16}}><div style={{textAlign:"right"}}><div style={{fontSize:15,fontWeight:700}}>{wo.cost?fmt(wo.cost):"-"}</div><Badge label={wo.status}/></div>{canEdit&&<div style={{display:"flex",flexDirection:"column",gap:4}}><button onClick={()=>startEdit(wo)} style={{padding:"4px 8px",borderRadius:5,border:"1px solid #E0E0E0",background:"#fff",cursor:"pointer"}}><Pencil size={12} color="#525252"/></button><button onClick={()=>handleDelete(wo.id)} style={{padding:"4px 8px",borderRadius:5,border:"1px solid #E0E0E0",background:"#fff",cursor:"pointer"}}><Trash2 size={12} color="#DA1E28"/></button></div>}</div></div>))}
    {list.length===0&&(<div style={{background:"#fff",borderRadius:12,border:"1px solid #E8ECF1",padding:"28px 18px",textAlign:"center",color:"#8D8D8D",fontSize:13}}>{woQuery?<>No work orders matching "{woQ}".</>:"No work orders yet."}</div>)}
    {showAdd&&(<Modal title={editW?"Edit Work Order":"New Work Order"} onClose={()=>{setShowAdd(false);setEditW(null);}}><Field label="Asset *"><SearchSelect options={[...vehicles.map(v=>({value:v.name,label:`${v.name} (${v.id})`})),...generators.map(g=>({value:g.name,label:`${g.name} (${g.id})`}))]} value={form.asset} onChange={v=>setForm({...form,asset:v})} placeholder="Search vehicles & generators..."/></Field><div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}><Field label="Type"><select style={inp} value={form.type} onChange={e=>setForm({...form,type:e.target.value})}><option>Repair</option><option>Preventive</option><option>Inspection</option><option>Major Overhaul</option></select></Field><Field label="Priority"><select style={inp} value={form.priority} onChange={e=>setForm({...form,priority:e.target.value})}><option>Critical</option><option>High</option><option>Medium</option><option>Low</option></select></Field></div>{editW&&<Field label="Status"><select style={inp} value={form.status} onChange={e=>setForm({...form,status:e.target.value})}><option>Open</option><option>In Progress</option><option>Completed</option></select></Field>}<Field label="Description *"><textarea style={{...inp,minHeight:60,resize:"vertical"}} value={form.desc} onChange={e=>setForm({...form,desc:e.target.value})}/></Field><div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}><Field label="Assigned To"><SearchSelect options={(vendors||[]).filter(v=>v.type==="Mechanic"||v.type==="Service"||v.type==="Electrician"||v.type==="Body Shop").map(v=>({value:v.name,label:v.name+" ("+v.type+")"}))} value={form.assignee} onChange={v=>setForm({...form,assignee:v})} placeholder="Search vendors..."/></Field><Field label="Due Date"><input style={inp} type="date" value={form.due} onChange={e=>setForm({...form,due:e.target.value})}/></Field></div><Field label="Est. Cost"><input style={inp} type="number" placeholder="250000" value={form.cost} onChange={e=>setForm({...form,cost:e.target.value})}/></Field>{docUploads&&<Field label="Invoice / Receipt"><DocUpload folder="wo-invoices" value={form.invoicePath} onChange={v=>setForm({...form,invoicePath:v})}/></Field>}<div style={{display:"flex",gap:10,justifyContent:"flex-end",marginTop:8}}><button onClick={()=>{setShowAdd(false);setEditW(null);}} style={{padding:"9px 20px",borderRadius:8,border:"1.5px solid #E0E0E0",background:"#fff",color:"#525252",fontSize:13,fontWeight:600,cursor:"pointer"}}>Cancel</button><button onClick={handleSave} disabled={!form.asset||!form.desc} style={{display:"flex",alignItems:"center",gap:6,padding:"9px 20px",borderRadius:8,border:"none",background:(form.asset&&form.desc)?P:"#C6C6C6",color:"#fff",fontSize:13,fontWeight:600,cursor:(form.asset&&form.desc)?"pointer":"not-allowed"}}><Save size={14}/>{editW?"Update":"Create"}</button></div></Modal>)}</div>);
}


function FuelPage({fuelLogs,setFuelLogs,vehicles,generators,canEdit,odoLog,setOdoLog,vendors,docUploads}){
  const [tab,setTab]=useState("vehicles");const [showAdd,setShowAdd]=useState(false);const [fuelFilt,setFuelFilt]=useState("All");const [editF,setEditF]=useState(null);const [showOdo,setShowOdo]=useState(false);const [odoAsset,setOdoAsset]=useState("");const [odoVal,setOdoVal]=useState("");const [odoDate,setOdoDate]=useState(new Date().toISOString().split("T")[0]);
  const defForm={asset:"",date:new Date().toISOString().split("T")[0],litres:"",cost:"",reading:"",station:"",fuelType:"Diesel",costPerL:"",receiptPath:""};
  const [form,setForm]=useState(defForm);
  const data=(tab==="vehicles"?fuelLogs.filter(f=>!f.isGen):fuelLogs.filter(f=>f.isGen)).filter(f=>fuelFilt==="All"||f.fuelType===fuelFilt);
  const assetOpts=tab==="vehicles"?vehicles.map(v=>({id:v.id,name:v.name})):generators.map(g=>({id:g.id,name:g.name}));
  const getAssetName=(id,isGen)=>{if(!isGen){const v=vehicles.find(x=>x.id===id);return v?v.name:id;}const g=generators.find(x=>x.id===id);return g?g.name:id;};
  const {deltas:fDeltas,usual:fUsual}=useMemo(()=>allMeterDeltas(fuelLogs),[fuelLogs]);
  const calcConsumption=(f)=>{const d=fDeltas.get(f.id)||{};const grey="#8D8D8D";if(d.flag==="none")return {text:"no reading",color:grey,title:"No usable meter reading on this entry (blank, or a placeholder like 111111)"};if(d.flag==="same")return {text:"not updated",color:grey,title:"Same reading as the previous fill - the meter was not read"};if(d.flag==="seq")return {text:"check reading",color:"#DA1E28",title:"Out of sequence with the readings around it - probably a typo"};if(!(d.delta>0&&d.litres>0))return {text:"-",color:grey,title:""};const span=d.since?" - measured over every fill since "+d.since:"";if(f.isGen){const r=d.litres/d.delta;return {text:r.toFixed(1),color:r>15?"#DA1E28":r>8?"#FF832B":"#24A148",title:(Math.round(d.delta*10)/10).toLocaleString()+" hrs on "+Math.round(d.litres)+" L"+span};}const k=d.delta/d.litres,u=fUsual.get(f.asset);return {text:k.toFixed(1),color:kmPerLColor(k,u),title:d.delta.toLocaleString()+" km on "+Math.round(d.litres)+" L"+(u?" - usual for this vehicle "+u.toFixed(1)+" km/L":"")+span};};
  const getLastReading=(assetId)=>{const logs=fuelLogs.filter(f=>f.asset===assetId&&!isPlaceholderReading(f.reading)).sort((a,b)=>b.date.localeCompare(a.date)||b.reading-a.reading);return logs.length>0?logs[0].reading:null;};
  const handleSave=async()=>{const reading=parseFloat(form.reading)||0;const entry={asset:form.asset,date:form.date,litres:parseFloat(form.litres)||0,cost:parseFloat(form.cost)||0,reading,station:form.station,isGen:tab==="generators",fuelType:form.fuelType||"Diesel",receiptPath:docUploads?(form.receiptPath||""):undefined};try{if(editF){await db.updateFuelLog(editF,fromFL(entry));setFuelLogs(fuelLogs.map(f=>f.id===editF?{...f,...entry}:f));setEditF(null);}else{const saved=await db.addFuelLog(fromFL(entry));if(saved){setFuelLogs(prev=>[...prev,toFL(saved)]);}else{const all=await db.getFuelLogs();setFuelLogs(all.map(toFL));}if(reading>0){const odoSaved=await db.addOdoLog({asset:form.asset,reading,date:form.date,type:"fuel"});setOdoLog([...odoLog,toOdo(odoSaved)]);}}setShowAdd(false);setForm(defForm);}catch(e){alert("Error: "+e.message);}};
  const handleDelete=async(id)=>{if(confirm("Delete this fuel entry?")){try{await db.deleteFuelLog(id);setFuelLogs(fuelLogs.filter(f=>f.id!==id));}catch(e){alert("Error: "+e.message);}}};
  const startEdit=(f)=>{const cpl=f.litres>0?(f.cost/f.litres).toFixed(2):"";setForm({asset:f.asset,date:f.date,litres:String(f.litres),cost:String(f.cost),reading:String(f.reading||""),station:f.station||"",fuelType:f.fuelType||"Diesel",costPerL:cpl,receiptPath:f.receiptPath||""});setEditF(f.id);setShowAdd(true);};
  const addOdoReading=()=>{const val=parseFloat(odoVal);if(!val||!odoAsset)return;setOdoLog([...odoLog,{id:odoLog.length+1,asset:odoAsset,reading:val,date:odoDate,type:"manual"}]);if(tab==="vehicles"){const vs=[...vehicles];const vi=vs.findIndex(v=>v.id===odoAsset);if(vi>=0)vs[vi]={...vs[vi],km:val};}setShowOdo(false);setOdoVal("");setOdoAsset("");};
  return(<div style={{display:"flex",flexDirection:"column",gap:14}}>
    <div style={{display:"grid",gridTemplateColumns:window.innerWidth<768?"1fr 1fr":"repeat(3,1fr)",gap:14}}><Kpi icon={Fuel} label="Vehicle Fuel" value={fmt(fuelLogs.filter(f=>!f.isGen).reduce((s,f)=>s+f.cost,0))}/><Kpi icon={Zap} label="Generator Fuel" value={fmt(fuelLogs.filter(f=>f.isGen).reduce((s,f)=>s+f.cost,0))}/><Kpi icon={DollarSign} label="Combined Spend" value={fmt(fuelLogs.reduce((s,f)=>s+f.cost,0))}/></div>
    <div style={{display:"flex",justifyContent:"space-between",flexWrap:"wrap",gap:8}}><div style={{display:"flex",gap:6}}>{["vehicles","generators"].map(t=>(<button key={t} onClick={()=>setTab(t)} style={{padding:"7px 16px",borderRadius:7,border:tab===t?`1.5px solid ${P}`:"1.5px solid #E0E0E0",background:tab===t?"#D0E2FF":"#fff",color:tab===t?P:"#525252",fontSize:12,fontWeight:600,cursor:"pointer",textTransform:"capitalize"}}>{t}</button>))}{["All","Diesel","Petrol"].map(ft=>(<button key={ft} onClick={()=>setFuelFilt(ft)} style={{padding:"7px 12px",borderRadius:7,border:fuelFilt===ft?"1.5px solid #8A3FFC":"1.5px solid #E0E0E0",background:fuelFilt===ft?"#E8DAFF":"#fff",color:fuelFilt===ft?"#8A3FFC":"#525252",fontSize:12,fontWeight:600,cursor:"pointer"}}>{ft}</button>))}</div>{canEdit&&<div style={{display:"flex",gap:6}}><button onClick={()=>setShowOdo(true)} style={{display:"flex",alignItems:"center",gap:5,padding:"8px 14px",borderRadius:9,border:"1.5px solid #E0E0E0",background:"#fff",fontSize:12,fontWeight:600,cursor:"pointer",color:"#525252"}}><Gauge size={14}/>Update Reading</button><button onClick={()=>{setEditF(null);setForm(defForm);setShowAdd(true);}} style={{display:"flex",alignItems:"center",gap:5,padding:"8px 16px",borderRadius:9,background:P,color:"#fff",border:"none",fontSize:12,fontWeight:600,cursor:"pointer"}}><Plus size={15}/>Log Fuel</button></div>}</div>
    <div style={{background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",overflow:"hidden"}}><table style={{width:"100%",borderCollapse:"collapse"}}><thead><tr style={{background:"#F4F4F4"}}>{["Date","Asset",tab==="vehicles"?"Odometer":"Hours","Litres","Cost",tab==="vehicles"?"km/L":"L/hr","Station",...(docUploads?["Receipt"]:[]),canEdit?"":""].filter(Boolean).map(h=>(<th key={h} style={th}>{h}</th>))}</tr></thead><tbody>{data.length===0?(<tr><td colSpan={(canEdit?8:7)+(docUploads?1:0)} style={{padding:20,textAlign:"center",color:"#8D8D8D",fontSize:13}}>No {tab} fuel logs yet.</td></tr>):data.map((f,idx)=>{const cons=calcConsumption(f);return(<tr key={f.id}><td style={tc}>{f.date}</td><td style={{...tc,fontWeight:600}}>{getAssetName(f.asset,f.isGen)}</td><td style={tc}>{(f.reading||0).toLocaleString()} {f.isGen?"hrs":"km"}</td><td style={tc}>{f.litres.toLocaleString()} L</td><td style={{...tc,fontWeight:600}}>{fmt(f.cost)}</td><td style={{...tc,fontWeight:700,color:cons.color}} title={cons.title}>{cons.text}</td><td style={{...tc,color:"#8D8D8D"}}>{f.station}</td>{docUploads&&<td style={tc}><DocLink path={f.receiptPath} title="View receipt"/></td>}{canEdit&&<td style={tc}><div style={{display:"flex",gap:4}}><button onClick={()=>startEdit(f)} style={{padding:"4px 8px",borderRadius:5,border:"1px solid #E0E0E0",background:"#fff",cursor:"pointer"}}><Pencil size={12} color="#525252"/></button><button onClick={()=>handleDelete(f.id)} style={{padding:"4px 8px",borderRadius:5,border:"1px solid #E0E0E0",background:"#fff",cursor:"pointer"}}><Trash2 size={12} color="#DA1E28"/></button></div></td>}</tr>);})}</tbody></table></div>
    {showOdo&&(<Modal title={`Update ${tab==="vehicles"?"Odometer":"Run Hours"}`} onClose={()=>setShowOdo(false)}><Field label={tab==="vehicles"?"Vehicle *":"Generator *"}><SearchSelect options={assetOpts.map(a=>({value:a.id,label:`${a.name} (${a.id})`}))} value={odoAsset} onChange={v=>setOdoAsset(v)} placeholder="Search assets..."/></Field><div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}><Field label={tab==="vehicles"?"New Reading (km) *":"New Hours *"}><input style={inp} type="number" placeholder={tab==="vehicles"?"e.g. 29100":"e.g. 4900"} value={odoVal} onChange={e=>setOdoVal(e.target.value)}/></Field><Field label="Date"><input style={inp} type="date" value={odoDate} onChange={e=>setOdoDate(e.target.value)}/></Field></div><div style={{display:"flex",gap:10,justifyContent:"flex-end",marginTop:8}}><button onClick={()=>setShowOdo(false)} style={{padding:"9px 20px",borderRadius:8,border:"1.5px solid #E0E0E0",background:"#fff",color:"#525252",fontSize:13,fontWeight:600,cursor:"pointer"}}>Cancel</button><button onClick={addOdoReading} disabled={!odoAsset||!odoVal} style={{padding:"9px 20px",borderRadius:8,border:"none",background:(odoAsset&&odoVal)?P:"#C6C6C6",color:"#fff",fontSize:13,fontWeight:600,cursor:(odoAsset&&odoVal)?"pointer":"not-allowed"}}><Save size={14}/> Save</button></div></Modal>)}
    {showAdd&&(<Modal title={editF?"Edit Fuel Entry":`Log ${tab==="generators"?"Generator":"Vehicle"} Fuel`} onClose={()=>{setShowAdd(false);setEditF(null);}}><Field label={tab==="generators"?"Generator *":"Vehicle *"}><SearchSelect options={assetOpts.map(a=>({value:a.id,label:`${a.name} (${a.id})`}))} value={form.asset} onChange={v=>setForm({...form,asset:v})} placeholder="Search assets..."/></Field>{form.asset&&(()=>{const lr=getLastReading(form.asset);return lr?<div style={{padding:"8px 12px",background:"#F4F4F4",borderRadius:8,fontSize:12,color:"#525252",marginBottom:10}}>Last reading: <strong>{lr.toLocaleString()} {tab==="vehicles"?"km":"hrs"}</strong></div>:null;})()}<div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}><Field label="Date"><input style={inp} type="date" value={form.date} onChange={e=>setForm({...form,date:e.target.value})}/></Field><Field label={tab==="vehicles"?"Odometer at Fill (km) *":"Run Hours at Fill *"}><input style={inp} type="number" placeholder={tab==="vehicles"?"e.g. 29100":"e.g. 4900"} value={form.reading} onChange={e=>setForm({...form,reading:e.target.value})}/></Field></div><div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}><Field label="Fuel Type"><select style={inp} value={form.fuelType||"Diesel"} onChange={e=>setForm({...form,fuelType:e.target.value})}><option>Diesel</option><option>Petrol</option></select></Field><Field label="Cost/Litre (₦)"><input style={inp} type="number" step="0.01" placeholder="e.g. 900" value={form.costPerL} onChange={e=>{const cpl=e.target.value;const l=form.litres;const newCost=cpl&&l?(parseFloat(cpl)*parseFloat(l)).toFixed(0):"";setForm({...form,costPerL:cpl,cost:newCost});}}/></Field></div><div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}><Field label="Litres *"><input style={inp} type="number" placeholder="e.g. 85" value={form.litres} onChange={e=>{const l=e.target.value;const cpl=form.costPerL;const newCost=cpl&&l?(parseFloat(cpl)*parseFloat(l)).toFixed(0):"";setForm({...form,litres:l,cost:newCost});}}/></Field><Field label="Total Cost (₦)"><input style={inp} type="number" placeholder="e.g. 76500" value={form.cost} onChange={e=>{const c=e.target.value;const l=form.litres;const newCpl=c&&l?(parseFloat(c)/parseFloat(l)).toFixed(2):"";setForm({...form,cost:c,costPerL:newCpl});}}/></Field></div><Field label="Station"><SearchSelect options={vendors.filter(v=>v.type==="Fuel"||v.type==="Both").map(v=>({value:v.name,label:v.name}))} value={form.station} onChange={v=>setForm({...form,station:v})} placeholder="Search stations..."/></Field>{docUploads&&<Field label="Receipt"><DocUpload folder="fuel-receipts" value={form.receiptPath} onChange={v=>setForm({...form,receiptPath:v})}/></Field>}<div style={{display:"flex",gap:10,justifyContent:"flex-end",marginTop:8}}><button onClick={()=>{setShowAdd(false);setEditF(null);}} style={{padding:"9px 20px",borderRadius:8,border:"1.5px solid #E0E0E0",background:"#fff",color:"#525252",fontSize:13,fontWeight:600,cursor:"pointer"}}>Cancel</button><button onClick={handleSave} disabled={!form.asset||!form.litres} style={{display:"flex",alignItems:"center",gap:6,padding:"9px 20px",borderRadius:8,border:"none",background:(form.asset&&form.litres)?P:"#C6C6C6",color:"#fff",fontSize:13,fontWeight:600,cursor:(form.asset&&form.litres)?"pointer":"not-allowed"}}><Save size={14}/>{editF?"Update":"Save"}</button></div></Modal>)}
  </div>);
}


function PapersPage({vehicles,papers,setPapers,canEdit,docTypes,setDocTypes,docUploads}){
  const [filt,setFilt]=useState("All");const [vFilt,setVFilt]=useState("All");const [showAdd,setShowAdd]=useState(false);const [editP,setEditP]=useState(null);const [showAddType,setShowAddType]=useState(false);const [newType,setNewType]=useState("");
  const defForm={vehicle:"",docType:docTypes[0]||"",issueDate:"",expiryDate:"",status:"Valid",note:"",docPath:""};
  const [form,setForm]=useState(defForm);
  const getVName=(id)=>{const v=vehicles.find(x=>x.id===id);return v?v.name:id;};
  const today=new Date().toISOString().split("T")[0];
  const autoStatus=(exp)=>{if(!exp)return"Valid";if(exp<today)return"Expired";const d=new Date(exp);const t=new Date(today);const diff=(d-t)/(1000*60*60*24);return diff<=30?"Expiring Soon":"Valid";};
  const list=papers.filter(p=>(filt==="All"||p.status===filt)&&(vFilt==="All"||p.vehicle===vFilt));
  const expired=papers.filter(p=>p.status==="Expired").length;
  const expiring=papers.filter(p=>p.status==="Expiring Soon").length;
  const handleSave=async()=>{const entry={...form,status:autoStatus(form.expiryDate),docPath:docUploads?(form.docPath||""):undefined};try{if(editP){await db.updatePaper(editP,fromP(entry));setPapers(papers.map(p=>p.id===editP?{...p,...entry}:p));setEditP(null);}else{const saved=await db.addPaper(fromP(entry));if(saved){setPapers(prev=>[...prev,toP(saved)]);}else{const all=await db.getPapers();setPapers(all.map(toP));}}setShowAdd(false);setForm(defForm);}catch(e){alert("Error: "+e.message);}};
  const handleDelete=async(id)=>{if(confirm("Delete this document?")){try{await db.deletePaper(id);setPapers(papers.filter(p=>p.id!==id));}catch(e){alert("Error: "+e.message);}}};
  const startEdit=(p)=>{setForm({vehicle:p.vehicle,docType:p.docType,issueDate:p.issueDate||"",expiryDate:p.expiryDate||"",status:p.status,note:p.note||"",docPath:p.docPath||""});setEditP(p.id);setShowAdd(true);};
  return(<div style={{display:"flex",flexDirection:"column",gap:14}}>
    <div style={{display:"grid",gridTemplateColumns:window.innerWidth<768?"1fr 1fr":"repeat(3,1fr)",gap:14}}><Kpi icon={FileCheck} label="Total Documents" value={papers.length}/><Kpi icon={AlertTriangle} label="Expiring Soon" value={expiring} accent="#FF832B"/><Kpi icon={X} label="Expired" value={expired} accent="#DA1E28"/></div>
    <div style={{display:"flex",justifyContent:"space-between",flexWrap:"wrap",gap:8}}><div style={{display:"flex",gap:6,flexWrap:"wrap"}}>{["All","Valid","Expiring Soon","Expired"].map(s=>(<button key={s} onClick={()=>setFilt(s)} style={{padding:"6px 14px",borderRadius:7,border:filt===s?`1.5px solid ${P}`:"1.5px solid #E0E0E0",background:filt===s?"#D0E2FF":"#fff",color:filt===s?P:"#525252",fontSize:12,fontWeight:600,cursor:"pointer"}}>{s}</button>))}<select style={{...inp,width:160,padding:"6px 10px",fontSize:12}} value={vFilt} onChange={e=>setVFilt(e.target.value)}><option value="All">All Vehicles</option>{vehicles.map(v=>(<option key={v.id} value={v.id}>{v.name}</option>))}</select></div>{canEdit&&<div style={{display:"flex",gap:6}}><button onClick={()=>setShowAddType(true)} style={{display:"flex",alignItems:"center",gap:4,padding:"8px 12px",borderRadius:9,border:"1.5px solid #E0E0E0",background:"#fff",fontSize:12,fontWeight:600,cursor:"pointer",color:"#525252"}}><Plus size={14}/>Doc Type</button><button onClick={()=>{setEditP(null);setForm(defForm);setShowAdd(true);}} style={{display:"flex",alignItems:"center",gap:5,padding:"8px 16px",borderRadius:9,background:P,color:"#fff",border:"none",fontSize:12,fontWeight:600,cursor:"pointer"}}><Plus size={15}/>Add Document</button></div>}</div>
    <div style={{background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",overflow:"hidden"}}><table style={{width:"100%",borderCollapse:"collapse"}}><thead><tr style={{background:"#F4F4F4"}}>{["Vehicle","Document","Issue Date","Expiry Date","Status","Note",...(docUploads?["File"]:[]),canEdit?"":""].filter(Boolean).map(h=>(<th key={h} style={th}>{h}</th>))}</tr></thead><tbody>{list.length===0?<tr><td colSpan={(canEdit?7:6)+(docUploads?1:0)} style={{padding:20,textAlign:"center",color:"#8D8D8D",fontSize:13}}>No documents found</td></tr>:list.map(p=>(<tr key={p.id}><td style={{...tc,fontWeight:600}}>{getVName(p.vehicle)}</td><td style={tc}>{p.docType}</td><td style={tc}>{p.issueDate||"-"}</td><td style={{...tc,fontWeight:600}}>{p.expiryDate||"-"}</td><td style={tc}><Badge label={p.status}/></td><td style={{...tc,color:"#8D8D8D",fontSize:12}}>{p.note||"-"}</td>{docUploads&&<td style={tc}><DocLink path={p.docPath} title="View document"/></td>}{canEdit&&<td style={tc}><div style={{display:"flex",gap:4}}><button onClick={()=>startEdit(p)} style={{padding:"4px 8px",borderRadius:5,border:"1px solid #E0E0E0",background:"#fff",cursor:"pointer"}}><Pencil size={12} color="#525252"/></button><button onClick={()=>handleDelete(p.id)} style={{padding:"4px 8px",borderRadius:5,border:"1px solid #E0E0E0",background:"#fff",cursor:"pointer"}}><Trash2 size={12} color="#DA1E28"/></button></div></td>}</tr>))}</tbody></table></div>
    {showAddType&&(<Modal title="Add Document Type" onClose={()=>setShowAddType(false)}><Field label="Document Type Name *"><input style={inp} placeholder="e.g. Customs Clearance" value={newType} onChange={e=>setNewType(e.target.value)}/></Field><div style={{marginBottom:12}}><div style={{fontSize:11,fontWeight:600,color:"#8D8D8D",marginBottom:6}}>Existing Types</div>{docTypes.map((dt,i)=>(<div key={i} style={{display:"flex",justifyContent:"space-between",padding:"6px 0",borderBottom:"1px solid #F4F4F4",fontSize:12}}><span>{dt}</span><button onClick={()=>setDocTypes(docTypes.filter((_,j)=>j!==i))} style={{background:"none",border:"none",color:"#DA1E28",fontSize:11,cursor:"pointer",fontWeight:600}}>Remove</button></div>))}</div><div style={{display:"flex",gap:10,justifyContent:"flex-end"}}><button onClick={()=>setShowAddType(false)} style={{padding:"9px 20px",borderRadius:8,border:"1.5px solid #E0E0E0",background:"#fff",color:"#525252",fontSize:13,fontWeight:600,cursor:"pointer"}}>Close</button><button onClick={()=>{if(newType.trim()){setDocTypes([...docTypes,newType.trim()]);setNewType("");}}} disabled={!newType.trim()} style={{padding:"9px 20px",borderRadius:8,border:"none",background:newType.trim()?P:"#C6C6C6",color:"#fff",fontSize:13,fontWeight:600,cursor:newType.trim()?"pointer":"not-allowed"}}>Add Type</button></div></Modal>)}
    {showAdd&&(<Modal title={editP?"Edit Document":"Add Document"} onClose={()=>{setShowAdd(false);setEditP(null);}}><Field label="Vehicle *"><SearchSelect options={vehicles.map(v=>({value:v.id,label:`${v.name} (${v.id})`}))} value={form.vehicle} onChange={v=>setForm({...form,vehicle:v})} placeholder="Search vehicles..."/></Field><Field label="Document Type *"><select style={inp} value={form.docType} onChange={e=>setForm({...form,docType:e.target.value})}>{docTypes.map(d=>(<option key={d}>{d}</option>))}</select></Field><div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}><Field label="Issue Date"><input style={inp} type="date" value={form.issueDate} onChange={e=>setForm({...form,issueDate:e.target.value})}/></Field><Field label="Expiry Date"><input style={inp} type="date" value={form.expiryDate} onChange={e=>setForm({...form,expiryDate:e.target.value})}/></Field></div><Field label="Note"><input style={inp} placeholder="e.g. Leadway Assurance policy #12345" value={form.note} onChange={e=>setForm({...form,note:e.target.value})}/></Field>{docUploads&&<Field label="Scanned Document"><DocUpload folder="vehicle-papers" value={form.docPath} onChange={v=>setForm({...form,docPath:v})}/></Field>}<div style={{display:"flex",gap:10,justifyContent:"flex-end",marginTop:8}}><button onClick={()=>{setShowAdd(false);setEditP(null);}} style={{padding:"9px 20px",borderRadius:8,border:"1.5px solid #E0E0E0",background:"#fff",color:"#525252",fontSize:13,fontWeight:600,cursor:"pointer"}}>Cancel</button><button onClick={handleSave} disabled={!form.vehicle||!form.docType} style={{display:"flex",alignItems:"center",gap:6,padding:"9px 20px",borderRadius:8,border:"none",background:(form.vehicle&&form.docType)?P:"#C6C6C6",color:"#fff",fontSize:13,fontWeight:600,cursor:(form.vehicle&&form.docType)?"pointer":"not-allowed"}}><Save size={14}/>{editP?"Update":"Save"}</button></div></Modal>)}
  </div>);
}

function ServicePage({vehicles,svcReminders,setSvcReminders,canEdit}){
  const [filt,setFilt]=useState("All");const [showAdd,setShowAdd]=useState(false);const [editS,setEditS]=useState(null);
  const defForm={vehicle:"",type:"Oil Change",intervalKm:"10000",intervalDays:"90",lastDoneKm:"",lastDoneDate:"",nextDueKm:"",nextDueDate:""};
  const [form,setForm]=useState(defForm);
  const getVName=(id)=>{const v=vehicles.find(x=>x.id===id);return v?v.name:id;};
  const autoStatus=(r)=>{const today=new Date().toISOString().split("T")[0];if(r.nextDueDate&&r.nextDueDate<today)return"Overdue";const v=vehicles.find(x=>x.id===r.vehicle);if(v&&r.nextDueKm&&v.km>=r.nextDueKm)return"Overdue";if(r.nextDueDate){const d=new Date(r.nextDueDate);const t=new Date(today);const diff=(d-t)/(1000*60*60*24);if(diff<=14)return"Due Soon";}if(v&&r.nextDueKm){const diff=r.nextDueKm-v.km;if(diff<=1000)return"Due Soon";}return"Upcoming";};
  const list=filt==="All"?svcReminders:svcReminders.filter(s=>s.status===filt);
  const overdue=svcReminders.filter(s=>s.status==="Overdue").length;
  const dueSoon=svcReminders.filter(s=>s.status==="Due Soon").length;
  const handleSave=async()=>{const entry={vehicle:form.vehicle,type:form.type,intervalKm:parseInt(form.intervalKm)||0,intervalDays:parseInt(form.intervalDays)||0,lastDoneKm:parseInt(form.lastDoneKm)||0,lastDoneDate:form.lastDoneDate,nextDueKm:parseInt(form.nextDueKm)||0,nextDueDate:form.nextDueDate};entry.status=autoStatus(entry);try{if(editS){await db.updateSvcReminder(editS,fromSR(entry));setSvcReminders(svcReminders.map(s=>s.id===editS?{...s,...entry}:s));setEditS(null);}else{const saved=await db.addSvcReminder(fromSR(entry));if(saved){setSvcReminders(prev=>[...prev,toSR(saved)]);}else{const all=await db.getSvcReminders();setSvcReminders(all.map(toSR));}}setShowAdd(false);setForm(defForm);}catch(e){alert("Error: "+e.message);}};
  const handleDelete=async(id)=>{if(confirm("Delete this reminder?")){try{await db.deleteSvcReminder(id);setSvcReminders(svcReminders.filter(s=>s.id!==id));}catch(e){alert("Error: "+e.message);}}};
  const startEdit=(s)=>{setForm({vehicle:s.vehicle,type:s.type,intervalKm:String(s.intervalKm||""),intervalDays:String(s.intervalDays||""),lastDoneKm:String(s.lastDoneKm||""),lastDoneDate:s.lastDoneDate||"",nextDueKm:String(s.nextDueKm||""),nextDueDate:s.nextDueDate||""});setEditS(s.id);setShowAdd(true);};
  const markDone=async(s)=>{const v=vehicles.find(x=>x.id===s.vehicle);const now=new Date().toISOString().split("T")[0];const km=v?v.km:s.lastDoneKm;const nextKm=km+(s.intervalKm||0);const nd=new Date(now);nd.setDate(nd.getDate()+(s.intervalDays||90));const nextDate=nd.toISOString().split("T")[0];const updated={...s,lastDoneKm:km,lastDoneDate:now,nextDueKm:nextKm,nextDueDate:nextDate};updated.status=autoStatus(updated);try{await db.updateSvcReminder(s.id,fromSR(updated));setSvcReminders(svcReminders.map(x=>x.id===s.id?updated:x));}catch(e){alert("Error: "+e.message);}};
  return(<div style={{display:"flex",flexDirection:"column",gap:14}}>
    <div style={{display:"grid",gridTemplateColumns:window.innerWidth<768?"1fr 1fr":"repeat(3,1fr)",gap:14}}><Kpi icon={Bell} label="Total Reminders" value={svcReminders.length}/><Kpi icon={Clock} label="Due Soon" value={dueSoon} accent="#FF832B"/><Kpi icon={AlertTriangle} label="Overdue" value={overdue} accent="#DA1E28"/></div>
    <div style={{display:"flex",justifyContent:"space-between",flexWrap:"wrap",gap:8}}><div style={{display:"flex",gap:6}}>{["All","Upcoming","Due Soon","Overdue"].map(s=>(<button key={s} onClick={()=>setFilt(s)} style={{padding:"6px 14px",borderRadius:7,border:filt===s?`1.5px solid ${P}`:"1.5px solid #E0E0E0",background:filt===s?"#D0E2FF":"#fff",color:filt===s?P:"#525252",fontSize:12,fontWeight:600,cursor:"pointer"}}>{s}</button>))}</div>{canEdit&&<button onClick={()=>{setEditS(null);setForm(defForm);setShowAdd(true);}} style={{display:"flex",alignItems:"center",gap:5,padding:"8px 16px",borderRadius:9,background:P,color:"#fff",border:"none",fontSize:12,fontWeight:600,cursor:"pointer"}}><Plus size={15}/>Add Reminder</button>}</div>
    <div style={{display:"flex",flexDirection:"column",gap:10}}>{list.length===0?<div style={{background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",padding:30,textAlign:"center",color:"#8D8D8D",fontSize:13}}>No service reminders found</div>:list.map(s=>(<div key={s.id} style={{background:"#fff",borderRadius:12,border:"1px solid #E8ECF1",padding:"14px 18px"}}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}><div><div style={{display:"flex",alignItems:"center",gap:8,marginBottom:4}}><span style={{fontSize:14,fontWeight:700}}>{s.type}</span><Badge label={s.status}/></div><div style={{fontSize:13,fontWeight:600,color:"#393939"}}>{getVName(s.vehicle)}</div><div style={{fontSize:11,color:"#8D8D8D",marginTop:3}}>Every {s.intervalKm?.toLocaleString()} km / {s.intervalDays} days | Last: {s.lastDoneDate||"N/A"} at {s.lastDoneKm?.toLocaleString()||"N/A"} km</div><div style={{fontSize:12,fontWeight:600,marginTop:4,color:s.status==="Overdue"?"#DA1E28":s.status==="Due Soon"?"#FF832B":"#525252"}}>Next: {s.nextDueDate||"N/A"} / {s.nextDueKm?.toLocaleString()||"N/A"} km</div></div>{canEdit&&<div style={{display:"flex",gap:6,alignItems:"center"}}><button onClick={()=>markDone(s)} style={{padding:"6px 12px",borderRadius:7,border:"none",background:"#24A148",color:"#fff",fontSize:11,fontWeight:600,cursor:"pointer"}}>Mark Done</button><button onClick={()=>startEdit(s)} style={{padding:"5px 8px",borderRadius:5,border:"1px solid #E0E0E0",background:"#fff",cursor:"pointer"}}><Pencil size={12} color="#525252"/></button><button onClick={()=>handleDelete(s.id)} style={{padding:"5px 8px",borderRadius:5,border:"1px solid #E0E0E0",background:"#fff",cursor:"pointer"}}><Trash2 size={12} color="#DA1E28"/></button></div>}</div></div>))}</div>
    {showAdd&&(<Modal title={editS?"Edit Reminder":"Add Service Reminder"} onClose={()=>{setShowAdd(false);setEditS(null);}}><Field label="Vehicle *"><SearchSelect options={vehicles.map(v=>({value:v.id,label:`${v.name} (${v.id})`}))} value={form.vehicle} onChange={v=>setForm({...form,vehicle:v})} placeholder="Search vehicles..."/></Field><Field label="Service Type"><input style={inp} placeholder="e.g. Oil Change, Tyre Rotation, Full Service" value={form.type} onChange={e=>setForm({...form,type:e.target.value})}/></Field><div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}><Field label="Interval (km)"><input style={inp} type="number" placeholder="10000" value={form.intervalKm} onChange={e=>setForm({...form,intervalKm:e.target.value})}/></Field><Field label="Interval (days)"><input style={inp} type="number" placeholder="90" value={form.intervalDays} onChange={e=>setForm({...form,intervalDays:e.target.value})}/></Field></div><div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}><Field label="Last Done (km)"><input style={inp} type="number" value={form.lastDoneKm} onChange={e=>setForm({...form,lastDoneKm:e.target.value})}/></Field><Field label="Last Done Date"><input style={inp} type="date" value={form.lastDoneDate} onChange={e=>setForm({...form,lastDoneDate:e.target.value})}/></Field></div><div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}><Field label="Next Due (km)"><input style={inp} type="number" value={form.nextDueKm} onChange={e=>setForm({...form,nextDueKm:e.target.value})}/></Field><Field label="Next Due Date"><input style={inp} type="date" value={form.nextDueDate} onChange={e=>setForm({...form,nextDueDate:e.target.value})}/></Field></div><div style={{display:"flex",gap:10,justifyContent:"flex-end",marginTop:8}}><button onClick={()=>{setShowAdd(false);setEditS(null);}} style={{padding:"9px 20px",borderRadius:8,border:"1.5px solid #E0E0E0",background:"#fff",color:"#525252",fontSize:13,fontWeight:600,cursor:"pointer"}}>Cancel</button><button onClick={handleSave} disabled={!form.vehicle} style={{display:"flex",alignItems:"center",gap:6,padding:"9px 20px",borderRadius:8,border:"none",background:form.vehicle?P:"#C6C6C6",color:"#fff",fontSize:13,fontWeight:600,cursor:form.vehicle?"pointer":"not-allowed"}}><Save size={14}/>{editS?"Update":"Save"}</button></div></Modal>)}
  </div>);
}

function InspectionPage({vehicles,drivers,inspections,setInspections,canEdit,inspItems,setInspItems}){
  const [showAdd,setShowAdd]=useState(false);const [showDetail,setShowDetail]=useState(null);const [showAddItem,setShowAddItem]=useState(false);const [newItem,setNewItem]=useState("");
  const defForm={vehicle:"",driver:"",date:new Date().toISOString().split("T")[0],odometer:"",items:{},notes:""};
  const [form,setForm]=useState(defForm);
  const getVName=(id)=>{const v=vehicles.find(x=>x.id===id);return v?v.name:id;};
  const passRate=inspections.length>0?Math.round((inspections.filter(i=>i.status==="Pass").length/inspections.length)*100):0;
  const todayCount=inspections.filter(i=>i.date===new Date().toISOString().split("T")[0]).length;
  const failCount=inspections.filter(i=>i.status==="Fail").length;
  const handleSave=async()=>{const hasFail=Object.values(form.items).includes("Fail");try{const saved=await db.addInspection({vehicle:form.vehicle,driver:form.driver,date:form.date,items:form.items,notes:form.notes,status:hasFail?"Fail":"Pass"});if(saved){setInspections(prev=>[...prev,saved]);}else{const all=await db.getInspections();setInspections(all);}setShowAdd(false);setForm(defForm);}catch(e){alert("Error: "+e.message);}};
  const handleDelete=async(id)=>{if(confirm("Delete this inspection?")){try{await db.deleteInspection(id);setInspections(inspections.filter(i=>i.id!==id));}catch(e){alert("Error: "+e.message);}}};
  return(<div style={{display:"flex",flexDirection:"column",gap:14}}>
    <div style={{display:"grid",gridTemplateColumns:window.innerWidth<768?"1fr 1fr":"repeat(3,1fr)",gap:14}}><Kpi icon={CheckCircle} label="Today's Inspections" value={todayCount}/><Kpi icon={ClipboardList} label="Pass Rate" value={passRate+"%"} accent="#24A148"/><Kpi icon={AlertTriangle} label="Failed" value={failCount} accent="#DA1E28"/></div>
    <div style={{display:"flex",justifyContent:"flex-end",gap:6}}>{canEdit&&<><button onClick={()=>setShowAddItem(true)} style={{display:"flex",alignItems:"center",gap:4,padding:"8px 12px",borderRadius:9,border:"1.5px solid #E0E0E0",background:"#fff",fontSize:12,fontWeight:600,cursor:"pointer",color:"#525252"}}><Plus size={14}/>Checklist Item</button><button onClick={()=>{const items={};inspItems.forEach((_,i)=>{items[i]="Pass";});setForm({...defForm,items});setShowAdd(true);}} style={{display:"flex",alignItems:"center",gap:5,padding:"8px 16px",borderRadius:9,background:P,color:"#fff",border:"none",fontSize:12,fontWeight:600,cursor:"pointer"}}><Plus size={15}/>New Inspection</button></>}</div>
    <div style={{background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",overflow:"hidden"}}><table style={{width:"100%",borderCollapse:"collapse"}}><thead><tr style={{background:"#F4F4F4"}}>{["Date","Vehicle","Driver","Odometer","Result","Issues","",canEdit?"":""].filter(Boolean).map(h=>(<th key={h} style={th}>{h}</th>))}</tr></thead><tbody>{inspections.length===0?<tr><td colSpan={canEdit?8:7} style={{padding:20,textAlign:"center",color:"#8D8D8D",fontSize:13}}>No inspections yet</td></tr>:inspections.sort((a,b)=>b.date.localeCompare(a.date)).map(ins=>{const failItems=Object.entries(ins.items).filter(([_,v])=>v==="Fail").map(([k])=>inspItems[parseInt(k)]||`Item ${k}`);return(<tr key={ins.id}><td style={tc}>{ins.date}</td><td style={{...tc,fontWeight:600}}>{getVName(ins.vehicle)}</td><td style={tc}>{ins.driver}</td><td style={tc}>{ins.odometer?ins.odometer.toLocaleString()+" km":"-"}</td><td style={tc}><Badge label={ins.status}/></td><td style={{...tc,fontSize:12,color:failItems.length>0?"#DA1E28":"#24A148"}}>{failItems.length>0?failItems.join(", "):"All clear"}</td><td style={tc}><button onClick={()=>setShowDetail(ins)} style={{padding:"4px 10px",borderRadius:5,border:"1px solid #E0E0E0",background:"#fff",cursor:"pointer",fontSize:11,fontWeight:600,color:P}}>View</button></td>{canEdit&&<td style={tc}><button onClick={()=>handleDelete(ins.id)} style={{padding:"4px 8px",borderRadius:5,border:"1px solid #E0E0E0",background:"#fff",cursor:"pointer"}}><Trash2 size={12} color="#DA1E28"/></button></td>}</tr>);})}</tbody></table></div>
    {showDetail&&(<Modal title={`Inspection - ${getVName(showDetail.vehicle)} - ${showDetail.date}`} onClose={()=>setShowDetail(null)}><div style={{marginBottom:10}}><span style={{fontSize:12,color:"#8D8D8D"}}>Driver:</span> <strong>{showDetail.driver}</strong> &nbsp; <span style={{fontSize:12,color:"#8D8D8D"}}>Odometer:</span> <strong>{showDetail.odometer?showDetail.odometer.toLocaleString()+" km":"N/A"}</strong> &nbsp; <Badge label={showDetail.status}/></div><table style={{width:"100%",borderCollapse:"collapse"}}><tbody>{inspItems.map((item,i)=>(<tr key={i}><td style={{...tc,fontSize:13}}>{item}</td><td style={{...tc,textAlign:"right"}}><span style={{padding:"3px 10px",borderRadius:10,fontSize:11,fontWeight:600,background:showDetail.items[i]==="Pass"?"#24A14818":"#DA1E2818",color:showDetail.items[i]==="Pass"?"#24A148":"#DA1E28"}}>{showDetail.items[i]||"N/A"}</span></td></tr>))}</tbody></table>{showDetail.notes&&<div style={{marginTop:12,padding:10,background:"#F4F4F4",borderRadius:8,fontSize:12}}><strong>Notes:</strong> {showDetail.notes}</div>}</Modal>)}
    {showAddItem&&(<Modal title="Manage Checklist Items" onClose={()=>setShowAddItem(false)}><div style={{display:"flex",gap:8,marginBottom:16}}><input style={{...inp,flex:1}} placeholder="e.g. Seat belts" value={newItem} onChange={e=>setNewItem(e.target.value)}/><button onClick={()=>{if(newItem.trim()){setInspItems([...inspItems,newItem.trim()]);setNewItem("");}}} style={{padding:"9px 16px",borderRadius:8,border:"none",background:P,color:"#fff",fontSize:12,fontWeight:600,cursor:"pointer",whiteSpace:"nowrap"}}>Add</button></div>{inspItems.map((item,i)=>(<div key={i} style={{display:"flex",justifyContent:"space-between",padding:"8px 0",borderBottom:"1px solid #F4F4F4",fontSize:13}}><span>{item}</span><button onClick={()=>setInspItems(inspItems.filter((_,j)=>j!==i))} style={{background:"none",border:"none",color:"#DA1E28",fontSize:11,cursor:"pointer",fontWeight:600}}>Remove</button></div>))}<div style={{display:"flex",justifyContent:"flex-end",marginTop:12}}><button onClick={()=>setShowAddItem(false)} style={{padding:"9px 20px",borderRadius:8,border:"1.5px solid #E0E0E0",background:"#fff",color:"#525252",fontSize:13,fontWeight:600,cursor:"pointer"}}>Close</button></div></Modal>)}
    {showAdd&&(<Modal title="Daily Inspection" onClose={()=>setShowAdd(false)}><div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}><Field label="Vehicle *"><SearchSelect options={vehicles.map(v=>({value:v.id,label:`${v.name} (${v.id})`}))} value={form.vehicle} onChange={v=>setForm({...form,vehicle:v})} placeholder="Search vehicles..."/></Field><Field label="Driver *"><SearchSelect options={drivers.map(d=>({value:d.name,label:d.name}))} value={form.driver} onChange={v=>setForm({...form,driver:v})} placeholder="Search drivers..."/></Field></div><div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}><Field label="Date"><input style={inp} type="date" value={form.date} onChange={e=>setForm({...form,date:e.target.value})}/></Field><Field label="Odometer (km)"><input style={inp} type="number" placeholder="e.g. 45230" value={form.odometer} onChange={e=>setForm({...form,odometer:e.target.value})}/></Field></div><div style={{marginBottom:14}}><label style={{display:"block",fontSize:12,fontWeight:600,color:"#525252",marginBottom:8}}>Inspection Checklist</label>{inspItems.map((item,i)=>(<div key={i} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"8px 12px",background:i%2===0?"#F8FAFF":"#fff",borderRadius:6,marginBottom:2}}><span style={{fontSize:13}}>{item}</span><div style={{display:"flex",gap:6}}>{["Pass","Fail"].map(v=>(<button key={v} onClick={()=>setForm({...form,items:{...form.items,[i]:v}})} style={{padding:"4px 12px",borderRadius:6,border:form.items[i]===v?"none":"1.5px solid #E0E0E0",background:form.items[i]===v?(v==="Pass"?"#24A148":"#DA1E28"):"#fff",color:form.items[i]===v?"#fff":(v==="Pass"?"#24A148":"#DA1E28"),fontSize:11,fontWeight:600,cursor:"pointer"}}>{v}</button>))}</div></div>))}</div><Field label="Notes"><input style={inp} placeholder="Any issues or comments" value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})}/></Field><div style={{display:"flex",gap:10,justifyContent:"flex-end",marginTop:8}}><button onClick={()=>setShowAdd(false)} style={{padding:"9px 20px",borderRadius:8,border:"1.5px solid #E0E0E0",background:"#fff",color:"#525252",fontSize:13,fontWeight:600,cursor:"pointer"}}>Cancel</button><button onClick={handleSave} disabled={!form.vehicle||!form.driver} style={{display:"flex",alignItems:"center",gap:6,padding:"9px 20px",borderRadius:8,border:"none",background:(form.vehicle&&form.driver)?P:"#C6C6C6",color:"#fff",fontSize:13,fontWeight:600,cursor:(form.vehicle&&form.driver)?"pointer":"not-allowed"}}><Save size={14}/>Submit</button></div></Modal>)}
  </div>);
}

function VendorsPage({vendors,setVendors,vendorTypes,canEdit}){
  const [filt,setFilt]=useState("All");const [showAdd,setShowAdd]=useState(false);const [editV,setEditV]=useState(null);const [q,setQ]=useState("");
  const defForm={name:"",type:vendorTypes[0]||"Service",phone:"",email:"",contact:"",city:""};
  const [form,setForm]=useState(defForm);
  const list=vendors.filter(v=>(filt==="All"||v.type.includes(filt))&&(q===""||v.name.toLowerCase().includes(q.toLowerCase())));
  const handleSave=async()=>{try{if(editV){await db.updateVendor(editV,form);setVendors(vendors.map(v=>v.id===editV?{...v,...form}:v));setEditV(null);}else{const nid=`VN-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2,5).toUpperCase()}`;const saved=await db.addVendor({id:nid,...form});if(saved){setVendors(prev=>[...prev,saved]);}else{const all=await db.getVendors();setVendors(all);}}setShowAdd(false);setForm(defForm);}catch(e){alert("Error: "+e.message);}};
  const handleDelete=async(id)=>{if(confirm("Delete this vendor?")){try{await db.deleteVendor(id);setVendors(vendors.filter(v=>v.id!==id));}catch(e){alert("Error: "+e.message);}}};
  const startEdit=(v)=>{setForm({name:v.name,type:v.type||"Service",phone:v.phone||"",email:v.email||"",contact:v.contact||"",city:v.city||""});setEditV(v.id);setShowAdd(true);};
  return(<div style={{display:"flex",flexDirection:"column",gap:14}}>
    <div style={{display:"grid",gridTemplateColumns:window.innerWidth<768?"1fr 1fr":"repeat(3,1fr)",gap:14}}><Kpi icon={Briefcase} label="Total Vendors" value={vendors.length}/><Kpi icon={Wrench} label="Diesel Suppliers" value={vendors.filter(v=>v.type==="Diesel Supplier").length}/><Kpi icon={Fuel} label="Fuel Stations" value={vendors.filter(v=>v.type==="Fuel Station"||v.type==="Fuel").length}/></div>
    <div style={{display:"flex",justifyContent:"space-between",flexWrap:"wrap",gap:8}}><div style={{display:"flex",gap:6,alignItems:"center"}}>{["All",...(vendorTypes.length>0?vendorTypes:["Service","Fuel"])].map(s=>(<button key={s} onClick={()=>setFilt(s)} style={{padding:"6px 14px",borderRadius:7,border:filt===s?`1.5px solid ${P}`:"1.5px solid #E0E0E0",background:filt===s?"#D0E2FF":"#fff",color:filt===s?P:"#525252",fontSize:12,fontWeight:600,cursor:"pointer"}}>{s}</button>))}<div style={{display:"flex",alignItems:"center",gap:6,padding:"6px 12px",borderRadius:7,background:"#F4F4F4",marginLeft:6}}><Search size={13} color="#8D8D8D"/><input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search vendors..." style={{border:"none",outline:"none",background:"transparent",fontSize:12,width:140,fontFamily:"inherit"}}/></div></div>{canEdit&&<button onClick={()=>{setEditV(null);setForm(defForm);setShowAdd(true);}} style={{display:"flex",alignItems:"center",gap:5,padding:"8px 16px",borderRadius:9,background:P,color:"#fff",border:"none",fontSize:12,fontWeight:600,cursor:"pointer"}}><Plus size={15}/>Add Vendor</button>}</div>
    <div style={{background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",overflow:"hidden"}}><table style={{width:"100%",borderCollapse:"collapse"}}><thead><tr style={{background:"#F4F4F4"}}>{["Vendor","Type","Contact","Phone","City",canEdit?"":""].filter(Boolean).map(h=>(<th key={h} style={th}>{h}</th>))}</tr></thead><tbody>{list.length===0?<tr><td colSpan={canEdit?6:5} style={{padding:20,textAlign:"center",color:"#8D8D8D",fontSize:13}}>No vendors found</td></tr>:list.map(v=>(<tr key={v.id} onMouseEnter={e=>e.currentTarget.style.background="#F8FAFF"} onMouseLeave={e=>e.currentTarget.style.background=""}><td style={{...tc,fontWeight:600}}>{v.name}<div style={{fontSize:11,color:"#8D8D8D"}}>{v.id}</div></td><td style={tc}><span style={{fontSize:11,padding:"3px 10px",borderRadius:10,background:v.type.includes("Fuel")?"#D0E2FF":"#F4F4F4",color:v.type.includes("Fuel")?P:"#525252",fontWeight:600}}>{v.type||"Service"}</span></td><td style={tc}>{v.contact||v.email||"-"}</td><td style={tc}>{v.phone||"-"}</td><td style={tc}>{v.city||"-"}</td>{canEdit&&<td style={tc}><div style={{display:"flex",gap:4}}><button onClick={()=>startEdit(v)} style={{padding:"4px 8px",borderRadius:5,border:"1px solid #E0E0E0",background:"#fff",cursor:"pointer"}}><Pencil size={12} color="#525252"/></button><button onClick={()=>handleDelete(v.id)} style={{padding:"4px 8px",borderRadius:5,border:"1px solid #E0E0E0",background:"#fff",cursor:"pointer"}}><Trash2 size={12} color="#DA1E28"/></button></div></td>}</tr>))}</tbody></table></div>
    {showAdd&&(<Modal title={editV?"Edit Vendor":"Add Vendor"} onClose={()=>{setShowAdd(false);setEditV(null);}}><Field label="Vendor Name *"><input style={inp} placeholder="e.g. Kazeem Mechanic" value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></Field><Field label="Type"><select style={inp} value={form.type} onChange={e=>setForm({...form,type:e.target.value})}>{vendorTypes.length>0?vendorTypes.map(t=>(<option key={t}>{t}</option>)):<><option>Service</option><option>Fuel</option></>}</select></Field><div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}><Field label="Contact Name"><input style={inp} value={form.contact} onChange={e=>setForm({...form,contact:e.target.value})}/></Field><Field label="Phone"><input style={inp} placeholder="+234..." value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/></Field></div><div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}><Field label="Email"><input style={inp} type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></Field><Field label="City"><input style={inp} value={form.city} onChange={e=>setForm({...form,city:e.target.value})}/></Field></div><div style={{display:"flex",gap:10,justifyContent:"flex-end",marginTop:8}}><button onClick={()=>{setShowAdd(false);setEditV(null);}} style={{padding:"9px 20px",borderRadius:8,border:"1.5px solid #E0E0E0",background:"#fff",color:"#525252",fontSize:13,fontWeight:600,cursor:"pointer"}}>Cancel</button><button onClick={handleSave} disabled={!form.name} style={{display:"flex",alignItems:"center",gap:6,padding:"9px 20px",borderRadius:8,border:"none",background:form.name?P:"#C6C6C6",color:"#fff",fontSize:13,fontWeight:600,cursor:form.name?"pointer":"not-allowed"}}><Save size={14}/>{editV?"Update":"Save"}</button></div></Modal>)}
  </div>);
}

function ReportsPage({vehicles:allVehicles,generators:allGenerators,drivers,workOrders,fuelLogs,dieselReadings,dieselPurchases,dieselDistributions,dieselTransfers,vehicleGroups,gasCylinders,genBaselines,powerPeriods,nepaPeriodLogs,nepaSupply,nepaSupplyReady,user}){
  // The Dashboard's "Full report" link leaves a one-shot hint so this opens on
  // Diesel Usage with the same stores and dates. Read in the initialiser and
  // cleared in an effect (StrictMode calls initialisers twice in dev).
  const [hint]=useState(()=>{try{return JSON.parse(sessionStorage.getItem("fp.reports.open")||"null");}catch(e){return null;}});
  const [report,setReport]=useState(hint?.report||"fleet");
  const [groupFilter,setGroupFilter]=useState("All");
  const [storeFilter,setStoreFilter]=useState(Array.isArray(hint?.stores)?hint.stores:[]);
  useEffect(()=>{try{sessionStorage.removeItem("fp.reports.open");}catch(e){}},[]);
  const dieselStores=useMemo(()=>[...new Set((dieselReadings||[]).map(r=>r.storeLoc).filter(Boolean))].sort(),[dieselReadings]);
  const gasStores=useMemo(()=>[...new Set((gasCylinders||[]).map(c=>c.storeLoc).filter(Boolean))].sort(),[gasCylinders]);
  const nepaStores=useMemo(()=>[...new Set([...dieselStores,...(nepaSupply||[]).map(x=>x.storeLoc)].filter(Boolean))].sort(),[dieselStores,nepaSupply]);
  const [nepaView,setNepaView]=useState("phcn");   // NEPA vs Generator: days with PHCN hours | only over 24 h | all
  // Store scope for the diesel tabs. Like the vehicle Group, it only applies
  // where its control is visible -- an invisible filter would just look like
  // missing data on the other tabs.
  const DIESEL_REPORTS=["dieselusage","dieselcost","storecompare"];
  // Vehicle-group scope. Shadowing the props means every existing use of
  // `vehicles` below is filtered automatically. Generators belong to no vehicle
  // group, so a group selection drops them rather than showing a misleading mix
  // -- which is also why the scope only applies on the tabs that SHOW the Group
  // control: the diesel tabs are generator-based, and silently emptying them
  // from a control the user cannot see would just look like missing data.
  const GROUPABLE_REPORTS=["fleet","fuel","maintenance","driver"];
  const groupActive=groupFilter!=="All"&&GROUPABLE_REPORTS.includes(report);
  const vehicles=!groupActive?allVehicles:allVehicles.filter(v=>(groupFilter==="__none"?!v.group:v.group===groupFilter));
  const generators=groupActive?[]:allGenerators;
  const gvIds=new Set(vehicles.map(v=>v.id));
  const gvNames=new Set(vehicles.map(v=>v.name));
  const inGroupAsset=(assetId,isGen)=>!groupActive?true:(!isGen&&gvIds.has(assetId));
  const _rpNow=new Date();const _rpMonthStart=new Date(_rpNow.getFullYear(),_rpNow.getMonth(),1).toISOString().split("T")[0];
  const [dateFrom,setDateFrom]=useState(hint?.from||_rpMonthStart);const [dateTo,setDateTo]=useState(hint?.to||_rpNow.toISOString().split("T")[0]);const [fuelTypeFilter,setFuelTypeFilter]=useState("All");
  const tabs=[["fleet","Fleet Summary"],["fuel","Fuel Consumption"],["dieselusage","Diesel Usage"],["dieselcost","Diesel Cost"],["storecompare","Store Comparison"],["nepa","NEPA vs Generator"],["gas","Cooking Gas"],["maintenance","Maintenance & WO"],["driver","Driver Performance"]];
  // A row with no date is NOT in any date window. This used to return true,
  // so the 433 work orders with a blank `due` (imported history) passed every
  // date filter -- the Maintenance tab showed the same 432 Completed and the
  // same table no matter what range was picked, plus a phantom extra "Open".
  const inRange=(d)=>!d?false:(d>=dateFrom&&d<=dateTo);
  const fFL=fuelLogs.filter(f=>inRange(f.date)&&inGroupAsset(f.asset,f.isGen));
  const gWO=workOrders.filter(w=>!groupActive||(!w.isGen&&gvNames.has(w.asset)));
  const fWO=gWO.filter(w=>inRange(w.due));
  const storeScoped=storeFilter.length>0&&(DIESEL_REPORTS.includes(report)||report==="gas"||report==="nepa");   // the Stores picker is shown on these
  const inStores=s=>!storeScoped||storeFilter.includes(s);
  const fDRall=(dieselReadings||[]).filter(r=>inRange(r.date)&&inStores(r.storeLoc));
  const dieselExcluded=fDRall.filter(r=>(r.usedL||0)>IMPLAUSIBLE_READING_L);
  const fDR=fDRall.filter(r=>(r.usedL||0)<=IMPLAUSIBLE_READING_L);
  const fDD=(dieselDistributions||[]).filter(d=>inRange(d.date)&&inStores(d.storeLoc));
  const avgDieselPrice=(()=>{const priced=(dieselPurchases||[]).filter(p=>(p.pricePerL||0)>0);const tl=priced.reduce((s,p)=>s+(p.litres||0),0);const tcst=priced.reduce((s,p)=>s+(p.litres||0)*p.pricePerL,0);return tl>0?tcst/tl:0;})();
  const getVName=(id)=>{const v=vehicles.find(x=>x.id===id);return v?v.name:id;};
  const getGName=(id)=>{const g=generators.find(x=>x.id===id);return g?g.name:id;};
  const csvExport=(headers,rows,filename)=>{const csv=[headers.join(","),...rows.map(r=>r.map(c=>typeof c==="string"&&c.includes(",")?`"${c}"`:c).join(","))].join("\n");const blob=new Blob([csv],{type:"text/csv"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=filename+".csv";a.click();};
  const pdfExport=(title,headers,rows)=>{const w=window.open("","_blank");w.document.write(`<html><head><title>${title}</title><style>body{font-family:DM Sans,Arial,sans-serif;padding:30px;color:#161616}h1{font-size:20px;margin-bottom:4px}h2{font-size:12px;color:#8D8D8D;font-weight:400;margin-bottom:20px}table{width:100%;border-collapse:collapse;font-size:12px}th{background:#F4F4F4;padding:8px 12px;text-align:left;font-weight:600;border-bottom:2px solid #E0E0E0}td{padding:8px 12px;border-bottom:1px solid #F4F4F4}.logo{color:#0F62FE;font-size:24px;font-weight:700;margin-bottom:2px}@media print{button{display:none}}</style></head><body><div class="logo">FleetPro</div><h1>${title}</h1><h2>${dateFrom} to ${dateTo}</h2><table><thead><tr>${headers.map(h=>"<th>"+h+"</th>").join("")}</tr></thead><tbody>${rows.map(r=>"<tr>"+r.map(c=>"<td>"+c+"</td>").join("")+"</tr>").join("")}</tbody></table><br><button onclick="window.print();window.close();" style="padding:10px 20px;background:#0F62FE;color:#fff;border:none;border-radius:8px;cursor:pointer;font-size:13px;font-weight:600">Print / Save as PDF</button></body></html>`);w.document.close();};
  const card={background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",padding:20};
  const renderFleet=()=>{const statusCount=(arr,s)=>arr.filter(x=>x.status===s).length;const vData=[{name:"Active",v:statusCount(vehicles,"Active"),g:statusCount(generators,"Active")},{name:"In Shop/Maint",v:statusCount(vehicles,"In Shop"),g:statusCount(generators,"In Maintenance")},{name:"Out/Standby",v:statusCount(vehicles,"Out of Service"),g:statusCount(generators,"Standby")}];const headers=["Asset","ID","Type","Status","Location"];const vRows=vehicles.map(v=>[v.name,v.id,v.type,v.status,v.loc]);const gRows=generators.map(g=>[g.name,g.id,g.cap||"-",g.status,g.loc]);const allRows=[...vRows,...gRows];return(<div style={{display:"flex",flexDirection:"column",gap:16}}><div style={{display:"grid",gridTemplateColumns:window.innerWidth<768?"1fr 1fr":"repeat(4,1fr)",gap:14}}><Kpi icon={Truck} label="Total Vehicles" value={vehicles.length}/><Kpi icon={Zap} label="Total Generators" value={generators.length}/><Kpi icon={AlertTriangle} label="In Shop / Maint." value={statusCount(vehicles,"In Shop")+statusCount(generators,"In Maintenance")} accent="#FF832B"/><Kpi icon={ClipboardList} label="Open Work Orders" value={gWO.filter(w=>w.status!=="Completed").length}/></div><div style={card}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}><h4 style={{fontSize:14,fontWeight:700,margin:0}}>Fleet Status Overview</h4><div style={{display:"flex",gap:6}}><button onClick={()=>csvExport(headers,allRows,"fleet-summary")} style={{display:"flex",alignItems:"center",gap:4,padding:"6px 12px",borderRadius:7,border:"1.5px solid #E0E0E0",background:"#fff",fontSize:11,fontWeight:600,cursor:"pointer",color:"#525252"}}><Download size={12}/>CSV</button><button onClick={()=>pdfExport("Fleet Summary Report",headers,allRows)} style={{display:"flex",alignItems:"center",gap:4,padding:"6px 12px",borderRadius:7,border:"1.5px solid #E0E0E0",background:"#fff",fontSize:11,fontWeight:600,cursor:"pointer",color:"#525252"}}><Download size={12}/>PDF</button></div></div><ResponsiveContainer width="100%" height={220}><BarChart data={vData}><CartesianGrid strokeDasharray="3 3" stroke="#F4F4F4"/><XAxis dataKey="name" fontSize={11}/><YAxis fontSize={11}/><Tooltip/><Legend/><Bar dataKey="v" name="Vehicles" fill={P} radius={[4,4,0,0]}/><Bar dataKey="g" name="Generators" fill="#8A3FFC" radius={[4,4,0,0]}/></BarChart></ResponsiveContainer></div><div style={card}><table style={{width:"100%",borderCollapse:"collapse"}}><thead><tr style={{background:"#F4F4F4"}}>{["Asset","ID","Type/Capacity","Status","Location"].map(h=>(<th key={h} style={th}>{h}</th>))}</tr></thead><tbody>{vehicles.map(v=>(<tr key={v.id}><td style={{...tc,fontWeight:600}}>{v.name}</td><td style={tc}>{v.id}</td><td style={tc}>{v.type}</td><td style={tc}><Badge label={v.status}/></td><td style={tc}>{v.loc}</td></tr>))}{generators.map(g=>(<tr key={g.id}><td style={{...tc,fontWeight:600}}>{g.name}</td><td style={tc}>{g.id}</td><td style={tc}>{g.cap||"-"}</td><td style={tc}><Badge label={g.status}/></td><td style={tc}>{g.loc}</td></tr>))}</tbody></table></div></div>);};
  const renderFuel=()=>{const ftf=fuelTypeFilter;const vFuel=fFL.filter(f=>!f.isGen&&(ftf==="All"||f.fuelType===ftf));const gFuel=fFL.filter(f=>f.isGen&&(ftf==="All"||f.fuelType===ftf));const totalV=vFuel.reduce((s,f)=>s+f.cost,0);const totalG=gFuel.reduce((s,f)=>s+f.cost,0);const {deltas:rD}=allMeterDeltas(fuelLogs);const byAsset={};vFuel.forEach(f=>{const n=getVName(f.asset);if(!byAsset[n])byAsset[n]={litres:0,cost:0,km:0,mL:0,fills:0,measured:0};const b=byAsset[n];b.litres+=f.litres;b.cost+=f.cost;b.fills++;const d=rD.get(f.id);if(d&&d.delta>0&&d.litres>0){b.km+=d.delta;b.mL+=d.litres;b.measured++;}});const vTot=Object.values(byAsset).reduce((t,d)=>({km:t.km+d.km,mL:t.mL+d.mL,fills:t.fills+d.fills,measured:t.measured+d.measured}),{km:0,mL:0,fills:0,measured:0});const assetData=Object.entries(byAsset).map(([name,d])=>({name:name.length>15?name.substring(0,15)+"..":name,cost:d.cost}));const headers=["Asset","Litres","Cost","Distance","km/L","Fills with reading"];const rows=Object.entries(byAsset).map(([name,d])=>[name,d.litres.toFixed(0),fmt(d.cost),d.km>0?d.km.toLocaleString()+" km":"-",d.mL>0?(d.km/d.mL).toFixed(1):"-",d.measured+" / "+d.fills]);const gHeaders=["Generator","Litres","Cost","Hours","L/hr"];const gByAsset={};gFuel.forEach(f=>{const n=getGName(f.asset);if(!gByAsset[n])gByAsset[n]={litres:0,cost:0,hrs:0,mL:0};const b=gByAsset[n];b.litres+=f.litres;b.cost+=f.cost;const d=rD.get(f.id);if(d&&d.delta>0&&d.litres>0){b.hrs+=d.delta;b.mL+=d.litres;}});const gRows=Object.entries(gByAsset).map(([name,d])=>[name,d.litres.toFixed(0),fmt(d.cost),d.hrs>0?(Math.round(d.hrs*10)/10).toLocaleString()+" hrs":"-",d.hrs>0?(d.mL/d.hrs).toFixed(1):"-"]);return(<div style={{display:"flex",flexDirection:"column",gap:16}}><div style={{display:"grid",gridTemplateColumns:window.innerWidth<768?"1fr 1fr":"repeat(4,1fr)",gap:14}}><Kpi icon={Fuel} label="Vehicle Fuel Spend" value={fmt(totalV)}/><Kpi icon={Zap} label="Generator Fuel Spend" value={fmt(totalG)}/><Kpi icon={DollarSign} label="Total Fuel Spend" value={fmt(totalV+totalG)} accent="#DA1E28"/><Kpi icon={Gauge} label="Total Litres" value={(vFuel.reduce((s,f)=>s+f.litres,0)+gFuel.reduce((s,f)=>s+f.litres,0)).toLocaleString()+" L"}/></div><div style={card}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}><h4 style={{fontSize:14,fontWeight:700,margin:0}}>Vehicle Fuel Cost by Asset</h4><div style={{display:"flex",gap:6}}><button onClick={()=>csvExport(headers,rows,"fuel-vehicles")} style={{display:"flex",alignItems:"center",gap:4,padding:"6px 12px",borderRadius:7,border:"1.5px solid #E0E0E0",background:"#fff",fontSize:11,fontWeight:600,cursor:"pointer",color:"#525252"}}><Download size={12}/>CSV</button><button onClick={()=>pdfExport("Vehicle Fuel Consumption Report",headers,rows)} style={{display:"flex",alignItems:"center",gap:4,padding:"6px 12px",borderRadius:7,border:"1.5px solid #E0E0E0",background:"#fff",fontSize:11,fontWeight:600,cursor:"pointer",color:"#525252"}}><Download size={12}/>PDF</button></div></div>{assetData.length>0&&<ResponsiveContainer width="100%" height={220}><BarChart data={assetData}><CartesianGrid strokeDasharray="3 3" stroke="#F4F4F4"/><XAxis dataKey="name" fontSize={10}/><YAxis fontSize={11}/><Tooltip formatter={(v)=>fmt(v)}/><Bar dataKey="cost" name="Cost" fill={P} radius={[4,4,0,0]}/></BarChart></ResponsiveContainer>}<table style={{width:"100%",borderCollapse:"collapse",marginTop:12}}><thead><tr style={{background:"#F4F4F4"}}>{headers.map(h=>(<th key={h} style={th}>{h}</th>))}</tr></thead><tbody>{rows.length===0?<tr><td colSpan={6} style={{...tc,textAlign:"center",color:"#8D8D8D"}}>No vehicle fuel data in range</td></tr>:rows.map((r,i)=>(<tr key={i}>{r.map((c,j)=>(<td key={j} style={{...tc,fontWeight:j===0?600:400}}>{c}</td>))}</tr>))}{rows.length>0&&<tr style={{background:"#F4F4F4"}}><td style={{...tc,fontWeight:700}}>Total</td><td style={{...tc,fontWeight:700}}>{Object.values(byAsset).reduce((s,d)=>s+d.litres,0).toLocaleString()} L</td><td style={{...tc,fontWeight:700}}>{fmt(Object.values(byAsset).reduce((s,d)=>s+d.cost,0))}</td><td style={{...tc,fontWeight:700}}>{vTot.km>0?vTot.km.toLocaleString()+" km":"-"}</td><td style={{...tc,fontWeight:700}}>{vTot.mL>0?(vTot.km/vTot.mL).toFixed(1):"-"}</td><td style={{...tc,fontWeight:700}}>{vTot.measured+" / "+vTot.fills}</td></tr>}</tbody></table></div><div style={card}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}><h4 style={{fontSize:14,fontWeight:700,margin:0}}>Generator Fuel by Asset</h4><div style={{display:"flex",gap:6}}><button onClick={()=>csvExport(gHeaders,gRows,"fuel-generators")} style={{display:"flex",alignItems:"center",gap:4,padding:"6px 12px",borderRadius:7,border:"1.5px solid #E0E0E0",background:"#fff",fontSize:11,fontWeight:600,cursor:"pointer",color:"#525252"}}><Download size={12}/>CSV</button><button onClick={()=>pdfExport("Generator Fuel Report",gHeaders,gRows)} style={{display:"flex",alignItems:"center",gap:4,padding:"6px 12px",borderRadius:7,border:"1.5px solid #E0E0E0",background:"#fff",fontSize:11,fontWeight:600,cursor:"pointer",color:"#525252"}}><Download size={12}/>PDF</button></div></div><table style={{width:"100%",borderCollapse:"collapse"}}><thead><tr style={{background:"#F4F4F4"}}>{gHeaders.map(h=>(<th key={h} style={th}>{h}</th>))}</tr></thead><tbody>{gRows.length===0?<tr><td colSpan={5} style={{...tc,textAlign:"center",color:"#8D8D8D"}}>No generator fuel data in range</td></tr>:gRows.map((r,i)=>(<tr key={i}>{r.map((c,j)=>(<td key={j} style={{...tc,fontWeight:j===0?600:400}}>{c}</td>))}</tr>))}</tbody></table></div></div>);};
  const renderMaint=()=>{const undated=gWO.filter(w=>!w.due).length;const open=fWO.filter(w=>w.status==="Open").length;const prog=fWO.filter(w=>w.status==="In Progress").length;const done=fWO.filter(w=>w.status==="Completed").length;const totalCost=fWO.reduce((s,w)=>s+(w.cost||0),0);const byType={};fWO.forEach(w=>{if(!byType[w.type])byType[w.type]={count:0,cost:0};byType[w.type].count++;byType[w.type].cost+=w.cost||0;});const typeData=Object.entries(byType).map(([t,d])=>({name:t,...d}));const headers=["Asset","WO ID","Type","Priority","Status","Cost","Due"];const rows=fWO.map(w=>[w.asset,w.id,w.type,w.priority,w.status,w.cost?fmt(w.cost):"-",w.due||"-"]);return(<div style={{display:"flex",flexDirection:"column",gap:16}}><div style={{display:"grid",gridTemplateColumns:window.innerWidth<768?"1fr 1fr":"repeat(4,1fr)",gap:14}}><Kpi icon={FileText} label="Open" value={open} accent="#F1C21B"/><Kpi icon={Clock} label="In Progress" value={prog} accent={P}/><Kpi icon={Wrench} label="Completed" value={done} accent="#24A148"/><Kpi icon={DollarSign} label="Total WO Cost" value={fmt(totalCost)}/></div>{undated>0&&(<div style={{display:"flex",alignItems:"center",gap:8,padding:"10px 14px",borderRadius:10,background:"#FFF8E1",border:"1px solid #F1C21B",fontSize:12,color:"#6F5500"}}><AlertTriangle size={15}/><span><b>{undated}</b> work order{undated>1?"s have":" has"} no due date, so {undated>1?"they are":"it is"} excluded from this date range. Give them a due date to make them countable in dated reports.</span></div>)}<div style={card}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}><h4 style={{fontSize:14,fontWeight:700,margin:0}}>Work Orders by Type</h4><div style={{display:"flex",gap:6}}><button onClick={()=>csvExport(headers,rows,"work-orders")} style={{display:"flex",alignItems:"center",gap:4,padding:"6px 12px",borderRadius:7,border:"1.5px solid #E0E0E0",background:"#fff",fontSize:11,fontWeight:600,cursor:"pointer",color:"#525252"}}><Download size={12}/>CSV</button><button onClick={()=>pdfExport("Maintenance & Work Orders Report",headers,rows)} style={{display:"flex",alignItems:"center",gap:4,padding:"6px 12px",borderRadius:7,border:"1.5px solid #E0E0E0",background:"#fff",fontSize:11,fontWeight:600,cursor:"pointer",color:"#525252"}}><Download size={12}/>PDF</button></div></div>{typeData.length>0&&<ResponsiveContainer width="100%" height={220}><BarChart data={typeData}><CartesianGrid strokeDasharray="3 3" stroke="#F4F4F4"/><XAxis dataKey="name" fontSize={11}/><YAxis fontSize={11}/><Tooltip formatter={(v,n)=>n==="cost"?fmt(v):v}/><Legend/><Bar dataKey="count" name="Count" fill="#8A3FFC" radius={[4,4,0,0]}/><Bar dataKey="cost" name="Cost" fill="#FF832B" radius={[4,4,0,0]}/></BarChart></ResponsiveContainer>}<table style={{width:"100%",borderCollapse:"collapse",marginTop:12}}><thead><tr style={{background:"#F4F4F4"}}>{headers.map(h=>(<th key={h} style={th}>{h}</th>))}</tr></thead><tbody>{rows.length===0?<tr><td colSpan={7} style={{...tc,textAlign:"center",color:"#8D8D8D"}}>No work orders in range</td></tr>:rows.map((r,i)=>(<tr key={i}>{r.map((c,j)=>(<td key={j} style={{...tc,fontWeight:j===0?600:400}}>{c}</td>))}</tr>))}</tbody></table></div></div>);};
  const renderDieselUsage=()=>{
    const u=dieselUsage({readings:dieselReadings,distributions:dieselDistributions,transfers:dieselTransfers,stores:storeFilter,from:dateFrom,to:dateTo});
    const stackKeys=storeFilter.length>=1&&storeFilter.length<=6?storeFilter:null;
    const cost=Math.round(u.total.used*avgDieselPrice);
    const scope=storeFilter.length===0?"All stores":storeFilter.length<=3?storeFilter.join(", "):storeFilter.length+" stores";
    const headers=["Store","Used (L)","Avg / day logged (L)","Received (L)","Transferred out (L)","Days logged","Flags"];
    const rows=u.rows.map(s=>[s.store,Math.round(s.used).toLocaleString(),s.days?Math.round(s.used/s.days).toLocaleString():"-",Math.round(s.received).toLocaleString(),Math.round(s.transferred).toLocaleString(),s.days,s.flags]);
    const xb={display:"flex",alignItems:"center",gap:4,padding:"6px 12px",borderRadius:7,border:"1.5px solid #E0E0E0",background:"#fff",fontSize:11,fontWeight:600,cursor:"pointer",color:"#525252"};
    return(<div style={{display:"flex",flexDirection:"column",gap:16}}>
      <div style={{display:"grid",gridTemplateColumns:window.innerWidth<768?"1fr 1fr":"repeat(4,1fr)",gap:14}}>
        <Kpi icon={Droplet} label="Diesel Used" value={Math.round(u.total.used).toLocaleString()+" L"} sub={scope}/>
        <Kpi icon={DollarSign} label="Est. Cost" value={fmt(cost)} accent="#DA1E28" sub={avgDieselPrice>0?"@ "+fmt(Math.round(avgDieselPrice))+"/L weighted avg":"no purchase prices yet"}/>
        <Kpi icon={Package} label="Received" value={Math.round(u.total.received).toLocaleString()+" L"} sub="admin deliveries"/>
        <Kpi icon={Send} label="Transferred Out" value={Math.round(u.total.transferred).toLocaleString()+" L"} sub="store tank to vehicles"/>
      </div>
      <div style={card}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12,gap:8,flexWrap:"wrap"}}><h4 style={{fontSize:14,fontWeight:700,margin:0}}>Diesel used per {u.unit} - {scope}</h4><div style={{display:"flex",gap:6}}><button onClick={()=>csvExport(headers,rows,"diesel-usage")} style={xb}><Download size={12}/>CSV</button><button onClick={()=>pdfExport("Diesel Usage - "+scope,headers,rows)} style={xb}><Download size={12}/>PDF</button></div></div>
        <DieselUsageChart series={u.series} stackKeys={stackKeys} height={240}/>
        {!stackKeys&&storeFilter.length>6&&<div style={{fontSize:11,color:"#8D8D8D",marginTop:4}}>Showing the combined total. Pick 6 or fewer stores to see each one in its own colour.</div>}
        <table style={{width:"100%",borderCollapse:"collapse",marginTop:12}}><thead><tr style={{background:"#F4F4F4"}}>{headers.map(h=>(<th key={h} style={th}>{h}</th>))}</tr></thead><tbody>
          {rows.length===0?<tr><td colSpan={7} style={{...tc,textAlign:"center",color:"#8D8D8D"}}>No diesel readings for these stores in this period</td></tr>:rows.map((r,i)=>(<tr key={i}>{r.map((c,j)=>(<td key={j} style={{...tc,fontWeight:j===0?600:400,color:j===6&&c>0?"#DA1E28":undefined}}>{c}</td>))}</tr>))}
          {rows.length>1&&<tr style={{background:"#F4F4F4"}}><td style={{...tc,fontWeight:700}}>Total</td><td style={{...tc,fontWeight:700}}>{Math.round(u.total.used).toLocaleString()}</td><td style={tc}>-</td><td style={{...tc,fontWeight:700}}>{Math.round(u.total.received).toLocaleString()}</td><td style={{...tc,fontWeight:700}}>{Math.round(u.total.transferred).toLocaleString()}</td><td style={tc}>-</td><td style={{...tc,fontWeight:700}}>{u.rows.reduce((t,s)=>t+s.flags,0)}</td></tr>}
        </tbody></table>
      </div>
    </div>);};
  const renderDieselCost=()=>{
    const byStore={};
    fDR.forEach(r=>{const s=byStore[r.storeLoc]=byStore[r.storeLoc]||{litres:0,hrs:0,readings:0};s.litres+=(r.usedL||0);s.hrs+=(r.hoursRun||0);s.readings++;});
    const totalL=Object.values(byStore).reduce((s,d)=>s+d.litres,0);
    const totalCost=Math.round(totalL*avgDieselPrice);
    const storeRows=Object.entries(byStore).filter(([,d])=>d.litres>0).map(([loc,d])=>({loc,...d,cost:Math.round(d.litres*avgDieselPrice),perHr:d.hrs>0?d.litres*avgDieselPrice/d.hrs:0,share:totalL>0?d.litres/totalL*100:0})).sort((a,b)=>b.cost-a.cost);
    const byMonth={};
    fDR.forEach(r=>{const m=r.date.slice(0,7);const s=byMonth[m]=byMonth[m]||{litres:0};s.litres+=(r.usedL||0);});
    const monthRows=Object.entries(byMonth).sort((a,b)=>a[0].localeCompare(b[0])).map(([m,d])=>({m,litres:Math.round(d.litres),cost:Math.round(d.litres*avgDieselPrice)}));
    const chartData=storeRows.slice(0,12).map(s=>({name:s.loc.length>12?s.loc.substring(0,12)+"..":s.loc,cost:s.cost}));
    const headers=["Store","Consumed (L)","Est. Cost","Hours Run","Cost/Hr","Share %"];
    const rows=storeRows.map(s=>[s.loc,Math.round(s.litres).toLocaleString(),fmt(s.cost),s.hrs.toFixed(1),s.perHr?fmt(Math.round(s.perHr)):"-",s.share.toFixed(1)+"%"]);
    return(<div style={{display:"flex",flexDirection:"column",gap:16}}>
      <div style={{display:"grid",gridTemplateColumns:window.innerWidth<768?"1fr 1fr":"repeat(4,1fr)",gap:14}}>
        <Kpi icon={DollarSign} label="Est. Diesel Cost" value={fmt(totalCost)} accent="#DA1E28" sub={`@ ${fmt(Math.round(avgDieselPrice))}/L weighted avg`}/>
        <Kpi icon={Droplet} label="Litres Consumed" value={Math.round(totalL).toLocaleString()+" L"}/>
        <Kpi icon={TrendingUp} label="Costliest Store" value={storeRows[0]?.loc||"-"} sub={storeRows[0]?fmt(storeRows[0].cost):""}/>
        <Kpi icon={Package} label="Stores Consuming" value={storeRows.length}/>
      </div>
      {avgDieselPrice===0&&<div style={{padding:"10px 14px",borderRadius:8,background:"#FFF8E1",border:"1px solid #FFE082",color:"#F57F17",fontSize:12}}>No diesel purchases recorded — cost is estimated at ₦0/L. Log purchases in Diesel Management to price consumption.</div>}
      <div style={card}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}><h4 style={{fontSize:14,fontWeight:700,margin:0}}>Diesel Cost by Store</h4><div style={{display:"flex",gap:6}}><button onClick={()=>csvExport(headers,rows,"diesel-cost")} style={{display:"flex",alignItems:"center",gap:4,padding:"6px 12px",borderRadius:7,border:"1.5px solid #E0E0E0",background:"#fff",fontSize:11,fontWeight:600,cursor:"pointer",color:"#525252"}}><Download size={12}/>CSV</button><button onClick={()=>pdfExport("Diesel Cost Report",headers,rows)} style={{display:"flex",alignItems:"center",gap:4,padding:"6px 12px",borderRadius:7,border:"1.5px solid #E0E0E0",background:"#fff",fontSize:11,fontWeight:600,cursor:"pointer",color:"#525252"}}><Download size={12}/>PDF</button></div></div>
        {chartData.length>0&&<ResponsiveContainer width="100%" height={220}><BarChart data={chartData}><CartesianGrid strokeDasharray="3 3" stroke="#F4F4F4"/><XAxis dataKey="name" fontSize={10}/><YAxis fontSize={11} tickFormatter={(v)=>v>=1e6?(v/1e6).toFixed(1)+"M":(v/1e3).toFixed(0)+"k"}/><Tooltip formatter={(v)=>fmt(v)}/><Bar dataKey="cost" name="Cost" fill={P} radius={[4,4,0,0]}/></BarChart></ResponsiveContainer>}
        <table style={{width:"100%",borderCollapse:"collapse",marginTop:12}}><thead><tr style={{background:"#F4F4F4"}}>{headers.map(h=>(<th key={h} style={th}>{h}</th>))}</tr></thead><tbody>
          {rows.length===0?<tr><td colSpan={6} style={{...tc,textAlign:"center",color:"#8D8D8D"}}>No diesel consumption in range</td></tr>:rows.map((r,i)=>(<tr key={i}>{r.map((c,j)=>(<td key={j} style={{...tc,fontWeight:j===0?600:400}}>{c}</td>))}</tr>))}
          {rows.length>0&&<tr style={{background:"#F4F4F4"}}><td style={{...tc,fontWeight:700}}>Total</td><td style={{...tc,fontWeight:700}}>{Math.round(totalL).toLocaleString()} L</td><td style={{...tc,fontWeight:700}}>{fmt(totalCost)}</td><td style={tc} colSpan={3}>-</td></tr>}
        </tbody></table>
      </div>
      <div style={card}>
        <h4 style={{fontSize:14,fontWeight:700,margin:"0 0 12px"}}>Monthly Trend</h4>
        {monthRows.length>0&&<ResponsiveContainer width="100%" height={180}><BarChart data={monthRows}><CartesianGrid strokeDasharray="3 3" stroke="#F4F4F4"/><XAxis dataKey="m" fontSize={10}/><YAxis fontSize={11} tickFormatter={(v)=>v>=1e6?(v/1e6).toFixed(1)+"M":(v/1e3).toFixed(0)+"k"}/><Tooltip formatter={(v)=>fmt(v)}/><Bar dataKey="cost" name="Cost" fill="#8A3FFC" radius={[4,4,0,0]}/></BarChart></ResponsiveContainer>}
      </div>
    </div>);};
  // ---- COOKING GAS (2026-10-13). Bought = purchase date in the period; lasted /
  // ran out fast = cylinders that FINISHED in the period. A store's "usual" is
  // learned from its whole history (gasUsualRate), as on the Cooking Gas page.
  const renderGas=()=>{
    const scoped=(gasCylinders||[]).filter(c=>inStores(c.storeLoc));
    const bought=scoped.filter(c=>inRange(c.purchaseDate));
    const finished=scoped.filter(c=>inRange(c.finishedDate));
    const hist={};(gasCylinders||[]).forEach(c=>{(hist[c.storeLoc]=hist[c.storeLoc]||[]).push(c);});
    const usualOf={};Object.entries(hist).forEach(([st,arr])=>{usualOf[st]=gasUsualRate(arr);});
    const typKg=st=>{const m={};(hist[st]||[]).forEach(c=>{m[c.kg]=(m[c.kg]||0)+1;});const b=Object.entries(m).sort((a,b)=>b[1]-a[1])[0];return b?Number(b[0]):50;};
    const isFast=c=>{const k=gasCheck(c,usualOf[c.storeLoc]);return!!(k&&k.fast);};
    const stores=[...new Set([...bought,...finished].map(c=>c.storeLoc))].sort();
    const list=stores.map(st=>{const b=bought.filter(c=>c.storeLoc===st),f=finished.filter(c=>c.storeLoc===st);const days=f.map(gasDays).filter(Boolean);const dsum=days.reduce((a,x)=>a+x,0);
      const using=(hist[st]||[]).find(c=>c.fixedDate&&!c.finishedDate);
      return{st,n:b.length,kg:b.reduce((a,c)=>a+c.kg,0),cost:b.reduce((a,c)=>a+(c.cost||0),0),fin:f.length,avgDays:days.length?dsum/days.length:null,kgDay:dsum>0?f.reduce((a,c)=>a+c.kg,0)/dsum:null,u:usualOf[st],tk:typKg(st),fast:f.filter(isFast).length,using};})
      .sort((a,b)=>b.kg-a.kg||a.st.localeCompare(b.st));
    const totKg=bought.reduce((a,c)=>a+c.kg,0),totCost=bought.reduce((a,c)=>a+(c.cost||0),0);
    const allDays=finished.map(gasDays).filter(Boolean);const avgDays=allDays.length?allDays.reduce((a,x)=>a+x,0)/allDays.length:null;
    const fastN=finished.filter(isFast).length;
    const monthly={};bought.forEach(c=>{const k=c.purchaseDate.slice(0,7);monthly[k]=(monthly[k]||0)+c.kg;});
    const chartData=Object.keys(monthly).sort().map(k=>({name:MON3[+k.slice(5,7)-1]+" "+k.slice(2,4),kg:monthly[k]}));
    const headers=["Store","Cylinders bought","Kg bought","Cost","Finished","Avg days lasted","Kg a day","Usually lasts","Ran out fast","In use now"];
    const rows=list.map(s=>[s.st,s.n,s.kg.toLocaleString(),s.cost?fmt(s.cost):"-",s.fin,s.avgDays!=null?s.avgDays.toFixed(1):"-",s.kgDay!=null?s.kgDay.toFixed(1):"-",s.u?"~"+Math.max(1,Math.round(s.tk/s.u))+" days / "+s.tk+" kg":"not known yet",s.fast||"-",s.using?"since "+s.using.fixedDate:"-"]);
    const cyl=[...new Map([...bought,...finished].map(c=>[c.id,c])).values()].sort((a,b)=>a.storeLoc.localeCompare(b.storeLoc)||(a.fixedDate||a.purchaseDate).localeCompare(b.fixedDate||b.purchaseDate));
    const cHeaders=["Store","Bought","Kg","Cost","Fixed","Finished","Days lasted","Kg a day","Check"];
    const cRows=cyl.map(c=>{const d=gasDays(c),k=gasCheck(c,usualOf[c.storeLoc]);return[c.storeLoc,c.purchaseDate,c.kg,c.cost!=null?fmt(c.cost):"-",c.fixedDate||"spare",c.finishedDate||(c.fixedDate?"in use":"-"),d??"-",d?(c.kg/d).toFixed(1):"-",!c.fixedDate?"spare":!c.finishedDate?"in use":k?(k.fast?"ran out fast (usually ~"+k.expected+" days)":"normal"):"-"];});
    const exBtn=(onClick,label)=>(<button onClick={onClick} style={{display:"flex",alignItems:"center",gap:4,padding:"6px 12px",borderRadius:7,border:"1.5px solid #E0E0E0",background:"#fff",fontSize:11,fontWeight:600,cursor:"pointer",color:"#525252"}}><Download size={12}/>{label}</button>);
    if(!list.length)return(<div style={{...card,padding:28,textAlign:"center",color:"#8D8D8D",fontSize:13}}>No cooking gas bought or finished in this period{storeScoped?" at the chosen stores":""}. Stores record their cylinders on the Cooking Gas page.</div>);
    return(<div style={{display:"flex",flexDirection:"column",gap:16}}>
      <div style={{display:"grid",gridTemplateColumns:window.innerWidth<768?"1fr 1fr":"repeat(4,1fr)",gap:14}}>
        <Kpi icon={Flame} label="Gas Bought" value={totKg.toLocaleString()+" kg"} sub={bought.length+" cylinder"+(bought.length===1?"":"s")}/>
        <Kpi icon={DollarSign} label="Gas Cost" value={totCost?fmt(totCost):"-"} sub={bought.some(c=>c.cost==null)?"some cylinders have no cost":""}/>
        <Kpi icon={Clock} label="Avg Days a Cylinder Lasted" value={avgDays!=null?avgDays.toFixed(1):"-"} sub={allDays.length+" finished in period"}/>
        <Kpi icon={AlertTriangle} label="Ran Out Fast" value={fastN} sub="under 70% of the store's usual" accent={fastN?"#DA1E28":undefined}/>
      </div>
      <div style={card}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}><h4 style={{fontSize:14,fontWeight:700,margin:0}}>Cooking Gas by Store</h4><div style={{display:"flex",gap:6}}>{exBtn(()=>csvExport(headers,rows,"cooking-gas-by-store"),"CSV")}{exBtn(()=>pdfExport("Cooking Gas Report",headers,rows),"PDF")}</div></div>
        {chartData.length>1&&<ResponsiveContainer width="100%" height={200}><BarChart data={chartData}><CartesianGrid strokeDasharray="3 3" stroke="#F4F4F4"/><XAxis dataKey="name" fontSize={10}/><YAxis fontSize={11}/><Tooltip formatter={(v)=>v.toLocaleString()+" kg"}/><Bar dataKey="kg" name="Kg bought" fill="#E8590C" radius={[4,4,0,0]}/></BarChart></ResponsiveContainer>}
        <div style={{overflow:"auto",marginTop:12}}><table style={{width:"100%",borderCollapse:"collapse",minWidth:900}}><thead><tr style={{background:"#F4F4F4"}}>{headers.map(h=>(<th key={h} style={{...th,whiteSpace:"nowrap"}}>{h}</th>))}</tr></thead><tbody>
          {list.map((s,i)=>(<tr key={s.st} style={{background:s.fast?"#FFF8F8":"transparent"}}>{rows[i].map((v,j)=>(<td key={j} style={{...tc,fontWeight:j===0?700:400,color:j===8&&s.fast?"#DA1E28":"#161616"}}>{v}</td>))}</tr>))}
        </tbody></table></div>
      </div>
      <div style={card}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}><h4 style={{fontSize:14,fontWeight:700,margin:0}}>Cylinders in this period</h4><div style={{display:"flex",gap:6}}>{exBtn(()=>csvExport(cHeaders,cRows,"cooking-gas-cylinders"),"CSV")}{exBtn(()=>pdfExport("Cooking Gas Cylinders",cHeaders,cRows),"PDF")}</div></div>
        <div style={{overflow:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",minWidth:820}}><thead><tr style={{background:"#F4F4F4"}}>{cHeaders.map(h=>(<th key={h} style={{...th,whiteSpace:"nowrap"}}>{h}</th>))}</tr></thead><tbody>
          {cyl.map((c,i)=>{const f=isFast(c);return(<tr key={c.id} style={{background:f?"#FFF8F8":"transparent"}}>{cRows[i].map((v,j)=>(<td key={j} style={{...tc,whiteSpace:"nowrap",fontWeight:j===0?600:400,color:j===8&&f?"#DA1E28":"#161616"}}>{v}</td>))}</tr>);})}
        </tbody></table></div>
      </div>
    </div>);};
  const renderNepa=()=>{
    if(!nepaSupplyReady)return(<div style={{...card,fontSize:13,color:"#525252"}}><b>Not switched on yet.</b> {user?.role==="Super Admin"?<>Run <code>supabase/migrations/20261117_nepa_supply.sql</code> in the Supabase SQL editor (it should end with 4 | 1), then refresh.</>:"The Super Admin has to switch on NEPA supply hours."}</div>);
    const pc=powerCheck({readings:dieselReadings,generators:allGenerators,baselines:genBaselines,supply:nepaSupply,powerPeriods,nepaLogs:nepaPeriodLogs,stores:storeScoped?storeFilter:null,from:dateFrom,to:dateTo});
    const f1=x=>x==null?"-":(Math.round(x*10)/10).toLocaleString();
    const exBtn=(onClick,label)=>(<button onClick={onClick} style={{display:"flex",alignItems:"center",gap:4,padding:"6px 12px",borderRadius:7,border:"1.5px solid #E0E0E0",background:"#fff",fontSize:11,fontWeight:600,cursor:"pointer",color:"#525252"}}><Download size={12}/>{label}</button>);
    const sl=pc.stores.filter(x=>x.phcnDays>0);
    const sHeaders=["Store","Days checked","NEPA - PHCN (avg h a day)","NEPA - store recorded (avg h a day)","Store minus PHCN (avg h)","Generator (avg h a day)","Days over 24 h","Generator hours while NEPA on","Diesel for those hours (L)","Generator follows NEPA"];
    const sRows=sl.map(x=>[x.store,x.judged,f1(x.avgPhcn),f1(x.avgRec),x.recDiff==null?"-":(x.recDiff>0?"+":"")+f1(x.recDiff),f1(x.avgGen),x.overlapDays||"-",x.overlapH?f1(x.overlapH):"-",x.overlapL?"~"+Math.round(x.overlapL).toLocaleString():"-",x.r==null?"-":followWord(x.r)+" ("+x.r.toFixed(2)+")"]);
    const shown=pc.days.filter(d=>nepaView==="all"?true:nepaView==="over"?d.flag:d.phcn!=null);
    const dHeaders=["Date","Store","NEPA - PHCN (h)","NEPA - store recorded (h)","Recorded from","Generator (h)","Diesel used (L)","NEPA + generator (h)","Over 24 h by (h)","Note"];
    const dRows=shown.map(d=>[d.date,d.store,f1(d.phcn),f1(d.rec),d.recSrc||"-",d.gen==null?"-":(d.kh?"~":"")+f1(d.gen),d.used==null?"-":d.used.toLocaleString(),f1(d.total),d.flag?f1(d.overlap):"-",d.note||""]);
    const naira=pc.overlapL&&avgDieselPrice?fmt(Math.round(pc.overlapL*avgDieselPrice)):null;
    return(<div style={{display:"flex",flexDirection:"column",gap:16}}>
      <div style={{display:"grid",gridTemplateColumns:window.innerWidth<768?"1fr 1fr":"repeat(4,1fr)",gap:14}}>
        <Kpi icon={Calendar} label="Store-days Checked" value={pc.judged} sub="PHCN hours + a generator reading"/>
        <Kpi icon={Zap} label="Generator On While NEPA Was On" value={f1(pc.overlapH)+" h"} sub={pc.overlapDays+" store-day"+(pc.overlapDays===1?"":"s")+" over 24 h"} accent={pc.overlapDays?"#DA1E28":undefined}/>
        <Kpi icon={Fuel} label="Diesel for Those Hours" value={"~"+Math.round(pc.overlapL).toLocaleString()+" L"} sub={naira?"about "+naira+" at the average price":"at each generator's usual rate"}/>
        <Kpi icon={TrendingDown} label="Generator Follows NEPA" value={followWord(pc.r)} sub={pc.r!=null?"correlation "+pc.r.toFixed(2)+" (-1 = perfect)":"needs 5 days or more"}/>
      </div>
      <div style={{...card,padding:"12px 16px",fontSize:12,color:"#525252",lineHeight:1.55}}>PHCN = NEPA. A day only has 24 hours, so <b>NEPA (PHCN) hours + generator hours over 24</b> means the generator ran while PHCN says power was on (counted from {OVERLAP_MIN_H} hour). PHCN's hours are for the whole feeder, so a store can still be without usable power while its feeder is on (low voltage, a fault on its line) - ask the store before concluding. Not judged: a day whose generator hours cover several days (it was not logged the day before), and Akure 4's meter, which counts in 10-hour steps. PHCN's hours are entered in Diesel Management → NEPA supply.</div>
      {!sl.length?<div style={{...card,padding:24,textAlign:"center",color:"#8D8D8D",fontSize:13}}>No PHCN hours entered for this period{storeScoped?" at the chosen stores":""}. Enter them in Diesel Management → NEPA supply (type them, or paste the PHCN analysis sheet).</div>:<>
      <div style={card}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12,flexWrap:"wrap",gap:8}}><h4 style={{fontSize:14,fontWeight:700,margin:0}}>By store</h4><div style={{display:"flex",gap:6}}>{exBtn(()=>csvExport(sHeaders,sRows,"nepa-vs-generator-by-store"),"CSV")}{exBtn(()=>pdfExport("NEPA vs Generator by store, "+dateFrom+" to "+dateTo,sHeaders,sRows),"PDF")}</div></div>
        <div style={{overflow:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",minWidth:1050}}><thead><tr style={{background:"#F4F4F4"}}>{sHeaders.map(h=>(<th key={h} style={{...th,whiteSpace:"nowrap"}}>{h}</th>))}</tr></thead><tbody>
          {sl.map((x,i)=>(<tr key={x.store} style={{background:x.overlapDays?"#FFF8F8":"transparent"}}>{sRows[i].map((v,j)=>(<td key={j} style={{...tc,whiteSpace:"nowrap",fontWeight:j===0?700:400,color:j>=6&&j<=8&&x.overlapDays?"#DA1E28":"#161616"}}>{v}</td>))}</tr>))}
        </tbody></table></div>
      </div>
      <div style={card}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12,flexWrap:"wrap",gap:8}}><div style={{display:"flex",gap:6,alignItems:"center",flexWrap:"wrap"}}><h4 style={{fontSize:14,fontWeight:700,margin:"0 8px 0 0"}}>Day by day</h4>{[["phcn","Days with PHCN hours"],["over","Only over 24 h"],["all","All days"]].map(([v,l])=>(<button key={v} onClick={()=>setNepaView(v)} style={{padding:"5px 12px",borderRadius:6,border:nepaView===v?"1.5px solid "+P:"1.5px solid #E0E0E0",background:nepaView===v?"#D0E2FF":"#fff",color:nepaView===v?P:"#525252",fontSize:11,fontWeight:600,cursor:"pointer"}}>{l}</button>))}</div><div style={{display:"flex",gap:6}}>{exBtn(()=>csvExport(dHeaders,dRows,"nepa-vs-generator-days"),"CSV")}{exBtn(()=>pdfExport("NEPA vs Generator day by day, "+dateFrom+" to "+dateTo,dHeaders,dRows),"PDF")}</div></div>
        <div style={{overflow:"auto",maxHeight:560}}><table style={{width:"100%",borderCollapse:"collapse",minWidth:1100}}><thead><tr>{dHeaders.map(h=>(<th key={h} style={{...th,whiteSpace:"nowrap",position:"sticky",top:0,background:"#F4F4F4",zIndex:1}}>{h}</th>))}</tr></thead><tbody>
          {shown.length===0?<tr><td colSpan={dHeaders.length} style={{...tc,textAlign:"center",color:"#8D8D8D"}}>Nothing to show</td></tr>
          :shown.map((d,i)=>(<tr key={d.store+"|"+d.date} style={{background:d.flag?"#FFF8F8":"transparent"}}>{dRows[i].map((v,j)=>(<td key={j} style={{...tc,whiteSpace:j===9?"normal":"nowrap",fontWeight:j===1?600:(j===8&&d.flag)?700:400,color:(j===8&&d.flag)?"#DA1E28":(j===4||j===9)?"#6F6F6F":"#161616",fontSize:(j===4||j===9)?12:13}}>{v}</td>))}</tr>))}
        </tbody></table></div>
      </div></>}
    </div>);};
  const renderStoreCompare=()=>{
    const byStore={};
    fDR.forEach(r=>{const s=byStore[r.storeLoc]=byStore[r.storeLoc]||{readings:0,hrs:0,litres:0,flags:0,evaluated:0,photo:0};s.readings++;s.hrs+=(r.hoursRun||0);s.litres+=(r.usedL||0);if(r.discrepancyLitres!=null)s.evaluated++;if(r.discrepancyFlag)s.flags++;if(r.genSource==="photo")s.photo++;});
    fDD.forEach(d=>{const s=byStore[d.storeLoc];if(s)s.received=(s.received||0)+(d.litres||0);});
    const list=Object.entries(byStore).map(([loc,s])=>({loc,...s,rate:s.hrs>0?s.litres/s.hrs:0,received:s.received||0,balance:(s.received||0)-s.litres,flagPct:s.evaluated>0?s.flags/s.evaluated*100:null,photoPct:s.readings>0?s.photo/s.readings*100:0})).sort((a,b)=>b.litres-a.litres);
    const withRate=list.filter(s=>s.rate>0);
    const best=withRate.length?[...withRate].sort((a,b)=>a.rate-b.rate)[0]:null;
    const worst=withRate.length?[...withRate].sort((a,b)=>b.rate-a.rate)[0]:null;
    const chartData=withRate.map(s=>({name:s.loc.length>12?s.loc.substring(0,12)+"..":s.loc,rate:Math.round(s.rate*100)/100}));
    const headers=["Store","Readings","Hours Run","Consumed (L)","L/hr","Received (L)","Balance (L)","Flags","Flag %","Photo %"];
    const rows=list.map(s=>[s.loc,s.readings,s.hrs.toFixed(1),Math.round(s.litres).toLocaleString(),s.rate?s.rate.toFixed(2):"-",s.received?Math.round(s.received).toLocaleString():"-",Math.round(s.balance).toLocaleString(),s.flags,s.flagPct!=null?s.flagPct.toFixed(0)+"%":"-",s.photoPct.toFixed(0)+"%"]);
    return(<div style={{display:"flex",flexDirection:"column",gap:16}}>
      <div style={{display:"grid",gridTemplateColumns:window.innerWidth<768?"1fr 1fr":"repeat(4,1fr)",gap:14}}>
        <Kpi icon={Package} label="Stores Reporting" value={list.length}/>
        <Kpi icon={TrendingDown} label="Most Efficient" value={best?.loc||"-"} sub={best?best.rate.toFixed(2)+" L/hr":""} accent="#24A148"/>
        <Kpi icon={TrendingUp} label="Heaviest Burner" value={worst?.loc||"-"} sub={worst?worst.rate.toFixed(2)+" L/hr":""} accent="#DA1E28"/>
        <Kpi icon={AlertTriangle} label="Total Flags" value={list.reduce((s,x)=>s+x.flags,0)}/>
      </div>
      <div style={card}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}><h4 style={{fontSize:14,fontWeight:700,margin:0}}>Consumption Rate by Store (L/hr)</h4><div style={{display:"flex",gap:6}}><button onClick={()=>csvExport(headers,rows,"store-comparison")} style={{display:"flex",alignItems:"center",gap:4,padding:"6px 12px",borderRadius:7,border:"1.5px solid #E0E0E0",background:"#fff",fontSize:11,fontWeight:600,cursor:"pointer",color:"#525252"}}><Download size={12}/>CSV</button><button onClick={()=>pdfExport("Store Comparison Report",headers,rows)} style={{display:"flex",alignItems:"center",gap:4,padding:"6px 12px",borderRadius:7,border:"1.5px solid #E0E0E0",background:"#fff",fontSize:11,fontWeight:600,cursor:"pointer",color:"#525252"}}><Download size={12}/>PDF</button></div></div>
        {chartData.length>0&&<ResponsiveContainer width="100%" height={220}><BarChart data={chartData}><CartesianGrid strokeDasharray="3 3" stroke="#F4F4F4"/><XAxis dataKey="name" fontSize={10}/><YAxis fontSize={11}/><Tooltip formatter={(v)=>v+" L/hr"}/><Bar dataKey="rate" name="L/hr" fill="#8A3FFC" radius={[4,4,0,0]}/></BarChart></ResponsiveContainer>}
        <div style={{overflow:"auto",marginTop:12}}><table style={{width:"100%",borderCollapse:"collapse",minWidth:780}}><thead><tr style={{background:"#F4F4F4"}}>{headers.map(h=>(<th key={h} style={{...th,whiteSpace:"nowrap"}}>{h}</th>))}</tr></thead><tbody>
          {rows.length===0?<tr><td colSpan={10} style={{...tc,textAlign:"center",color:"#8D8D8D"}}>No diesel readings in range</td></tr>
          :list.map((s,i)=>(<tr key={s.loc} style={{background:s.flagPct!=null&&s.flagPct>50?"#FFF8F8":""}}>
            <td style={{...tc,fontWeight:600}}>{s.loc}</td><td style={tc}>{s.readings}</td><td style={tc}>{s.hrs.toFixed(1)}</td><td style={tc}>{Math.round(s.litres).toLocaleString()}</td>
            <td style={{...tc,fontWeight:600}}>{s.rate?s.rate.toFixed(2):"-"}</td><td style={tc}>{s.received?Math.round(s.received).toLocaleString():"-"}</td>
            <td style={{...tc,color:s.balance<0?"#DA1E28":"#161616"}}>{Math.round(s.balance).toLocaleString()}</td>
            <td style={{...tc,fontWeight:s.flags>0?700:400,color:s.flags>0?"#DA1E28":"#161616"}}>{s.flags}</td>
            <td style={tc}>{s.flagPct!=null?s.flagPct.toFixed(0)+"%":"-"}</td><td style={tc}>{s.photoPct.toFixed(0)+"%"}</td>
          </tr>))}
        </tbody></table></div>
      </div>
    </div>);};
  const renderDriver=()=>{const headers=["Driver","ID","License","Status","Trips","Rating","Violations"];const rows=drivers.map(d=>[d.name,d.id,d.lic,d.status,d.trips||0,(d.rating||0)+"/5",d.violations||0]);const best=[...drivers].sort((a,b)=>(b.rating||0)-(a.rating||0));return(<div style={{display:"flex",flexDirection:"column",gap:16}}><div style={{display:"grid",gridTemplateColumns:window.innerWidth<768?"1fr 1fr":"repeat(4,1fr)",gap:14}}><Kpi icon={Users} label="Total Drivers" value={drivers.length}/><Kpi icon={Truck} label="On Duty" value={drivers.filter(d=>d.status==="On Duty").length} accent="#24A148"/><Kpi icon={AlertTriangle} label="Total Violations" value={drivers.reduce((s,d)=>s+(d.violations||0),0)} accent="#DA1E28"/><Kpi icon={Gauge} label="Avg Rating" value={(drivers.reduce((s,d)=>s+(d.rating||0),0)/Math.max(drivers.length,1)).toFixed(1)+"/5"}/></div><div style={card}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}><h4 style={{fontSize:14,fontWeight:700,margin:0}}>Driver Performance</h4><div style={{display:"flex",gap:6}}><button onClick={()=>csvExport(headers,rows,"driver-performance")} style={{display:"flex",alignItems:"center",gap:4,padding:"6px 12px",borderRadius:7,border:"1.5px solid #E0E0E0",background:"#fff",fontSize:11,fontWeight:600,cursor:"pointer",color:"#525252"}}><Download size={12}/>CSV</button><button onClick={()=>pdfExport("Driver Performance Report",headers,rows)} style={{display:"flex",alignItems:"center",gap:4,padding:"6px 12px",borderRadius:7,border:"1.5px solid #E0E0E0",background:"#fff",fontSize:11,fontWeight:600,cursor:"pointer",color:"#525252"}}><Download size={12}/>PDF</button></div></div><table style={{width:"100%",borderCollapse:"collapse"}}><thead><tr style={{background:"#F4F4F4"}}>{headers.map(h=>(<th key={h} style={th}>{h}</th>))}</tr></thead><tbody>{drivers.map(d=>(<tr key={d.id}><td style={{...tc,fontWeight:600}}>{d.name}</td><td style={tc}>{d.id}</td><td style={tc}>{d.lic}</td><td style={tc}><Badge label={d.status}/></td><td style={tc}>{d.trips||0}</td><td style={{...tc,fontWeight:600,color:(d.rating||0)>=4?"#24A148":(d.rating||0)>=3?"#FF832B":"#DA1E28"}}>{d.rating||0}/5</td><td style={{...tc,fontWeight:600,color:(d.violations||0)>0?"#DA1E28":"#24A148"}}>{d.violations||0}</td></tr>))}</tbody></table></div></div>);};
  return(<div style={{display:"flex",flexDirection:"column",gap:14}}>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:10}}>
      <div style={{display:"flex",gap:6}}>{tabs.map(([id,label])=>(<button key={id} onClick={()=>setReport(id)} style={{padding:"7px 16px",borderRadius:7,border:report===id?`1.5px solid ${P}`:"1.5px solid #E0E0E0",background:report===id?"#D0E2FF":"#fff",color:report===id?P:"#525252",fontSize:12,fontWeight:600,cursor:"pointer"}}>{label}</button>))}</div>
      <div style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}>{report==="fuel"&&<div style={{display:"flex",gap:4}}>{["All","Diesel","Petrol"].map(ft=>(<button key={ft} onClick={()=>setFuelTypeFilter(ft)} style={{padding:"5px 12px",borderRadius:6,border:fuelTypeFilter===ft?"1.5px solid "+P:"1.5px solid #E0E0E0",background:fuelTypeFilter===ft?"#D0E2FF":"#fff",color:fuelTypeFilter===ft?P:"#525252",fontSize:11,fontWeight:600,cursor:"pointer"}}>{ft}</button>))}</div>}{(DIESEL_REPORTS.includes(report)||report==="gas"||report==="nepa")&&(<><span style={{fontSize:12,color:"#6F6F6F",fontWeight:500}}>Stores:</span><StoreMultiSelect stores={report==="gas"?gasStores:report==="nepa"?nepaStores:dieselStores} value={storeFilter} onChange={setStoreFilter}/></>)}{GROUPABLE_REPORTS.includes(report)&&(<><span style={{fontSize:12,color:"#6F6F6F",fontWeight:500}}>Group:</span><select value={groupFilter} onChange={e=>setGroupFilter(e.target.value)} style={{...inp,width:160,padding:"6px 10px",fontSize:12}}><option value="All">All vehicles</option>{(vehicleGroups||[]).map(g=>(<option key={g} value={g}>{g}</option>))}<option value="__none">(No group)</option></select></>)}<span style={{fontSize:12,color:"#6F6F6F",fontWeight:500}}>Date Range:</span><input type="date" value={dateFrom} onChange={e=>setDateFrom(e.target.value)} style={{...inp,width:140,padding:"6px 10px",fontSize:12}}/><span style={{color:"#8D8D8D"}}>to</span><input type="date" value={dateTo} onChange={e=>setDateTo(e.target.value)} style={{...inp,width:140,padding:"6px 10px",fontSize:12}}/></div>
    </div>
    {DIESEL_REPORTS.includes(report)&&dieselExcluded.length>0&&<div style={{marginBottom:12}}><ImplausibleReadingsNote items={dieselExcluded}/></div>}{report==="fleet"&&renderFleet()}{report==="fuel"&&renderFuel()}{report==="dieselusage"&&renderDieselUsage()}{report==="dieselcost"&&renderDieselCost()}{report==="storecompare"&&renderStoreCompare()}{report==="nepa"&&renderNepa()}{report==="gas"&&renderGas()}{report==="maintenance"&&renderMaint()}{report==="driver"&&renderDriver()}
  </div>);
}

function ProfileEditor({user,setUser}){
  const [name,setName]=useState(user.name);const [saving,setSaving]=useState(false);const [msg,setMsg]=useState("");
  const [showPw,setShowPw]=useState(false);const [pw,setPw]=useState("");const [pw2,setPw2]=useState("");
  const handleSaveName=async()=>{if(!name.trim())return;setSaving(true);setMsg("");try{await db.updateProfile(user.id,{name:name.trim(),avatar:name.trim().split(" ").map(w=>w[0]).join("").toUpperCase().slice(0,2)});setUser({...user,name:name.trim(),avatar:name.trim().split(" ").map(w=>w[0]).join("").toUpperCase().slice(0,2)});setMsg("Profile updated!");}catch(e){setMsg("Error: "+e.message);}setSaving(false);};
  const handleChangePw=async()=>{if(pw.length<6){setMsg("Password must be at least 6 characters");return;}if(pw!==pw2){setMsg("Passwords don't match");return;}setSaving(true);setMsg("");try{const{error}=await supabase.auth.updateUser({password:pw});if(error)throw error;setMsg("Password updated!");setPw("");setPw2("");setShowPw(false);}catch(e){setMsg("Error: "+e.message);}setSaving(false);};
  return(<div><Field label="Full Name"><div style={{display:"flex",gap:8}}><input style={{...inp,flex:1}} value={name} onChange={e=>setName(e.target.value)}/><button onClick={handleSaveName} disabled={saving||name===user.name} style={{padding:"9px 16px",borderRadius:8,border:"none",background:(name!==user.name)?P:"#C6C6C6",color:"#fff",fontSize:12,fontWeight:600,cursor:(name!==user.name)?"pointer":"not-allowed"}}>{saving?"...":"Save"}</button></div></Field>{!showPw?<button onClick={()=>setShowPw(true)} style={{background:"none",border:"none",color:P,fontSize:12,fontWeight:600,cursor:"pointer",marginTop:8}}>Change Password</button>:<div style={{marginTop:12}}><Field label="New Password"><input style={inp} type="password" value={pw} onChange={e=>setPw(e.target.value)} placeholder="Min 6 characters"/></Field><Field label="Confirm Password"><input style={inp} type="password" value={pw2} onChange={e=>setPw2(e.target.value)} placeholder="Re-enter password"/></Field><div style={{display:"flex",gap:8,marginTop:8}}><button onClick={()=>{setShowPw(false);setPw("");setPw2("");}} style={{padding:"8px 16px",borderRadius:8,border:"1.5px solid #E0E0E0",background:"#fff",fontSize:12,fontWeight:600,cursor:"pointer",color:"#525252"}}>Cancel</button><button onClick={handleChangePw} disabled={saving||!pw} style={{padding:"8px 16px",borderRadius:8,border:"none",background:pw?P:"#C6C6C6",color:"#fff",fontSize:12,fontWeight:600,cursor:pw?"pointer":"not-allowed"}}>{saving?"...":"Update Password"}</button></div></div>}{msg&&<div style={{marginTop:10,padding:8,borderRadius:8,background:msg.startsWith("Error")?"#DA1E2818":"#24A14818",color:msg.startsWith("Error")?"#DA1E28":"#24A148",fontSize:12}}>{msg}</div>}</div>);
}

function SettingsPage({locations,setLocations,vehicleGroups,saveVehicleGroups,vendorTypes,setVendorTypes,users,setUsers,user,setUser,appSettings,setAppSettings,dieselLocks,setDieselLocks,imprestChain,setImprestChain,imprestReady}){
  const isAdmin=user?.role==="Super Admin"||user?.role==="Fleet Manager";
  const [tab,setTab]=useState(user?.role==="Store Staff"?"profile":"users");const [showAddUser,setShowAddUser]=useState(false);const [showAddLoc,setShowAddLoc]=useState(false);
  const [uf,setUf]=useState({name:"",email:"",password:"",role:"Viewer",store_location:""});
  // Super Admin sets another user's password. The browser cannot (it needs the
  // service-role key), so it asks the server function api/admin-set-password.js,
  // which checks the caller is the Super Admin and writes the change history.
  const [pwFor,setPwFor]=useState(null);
  const genPw=()=>{const cs="ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";const a=new Uint32Array(10);crypto.getRandomValues(a);let p=[...a].map(n=>cs[n%cs.length]).join("");if(!/[0-9]/.test(p))p=p.slice(0,9)+"7";return p;};
  const savePw=async()=>{const f=pwFor;if(f.pw.length<8){setPwFor({...f,msg:"Use at least 8 characters."});return;}if(f.pw!==f.pw2){setPwFor({...f,msg:"The two passwords don't match."});return;}
    setPwFor({...f,busy:true,msg:""});
    try{const{data:{session}}=await supabase.auth.getSession();
      const r=await fetch("/api/admin-set-password",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+(session?.access_token||"")},body:JSON.stringify({userId:f.u.id,password:f.pw})});
      let j=null;try{j=await r.json();}catch(e){}
      if(!r.ok||!j||!j.ok)throw new Error((j&&j.error)||(r.status===404?"The password service is not available here - it only runs on the live site.":"Could not set the password (error "+r.status+")."));
      setPwFor({...f,busy:false,done:true,msg:""});
    }catch(e){setPwFor({...f,busy:false,msg:e.message||String(e)});}};const [newLoc,setNewLoc]=useState("");const [newGrp,setNewGrp]=useState("");const [showAddGrp,setShowAddGrp]=useState(false);const [newVT,setNewVT]=useState("");const [showAddVT,setShowAddVT]=useState(false);const [loading,setLoading]=useState(false);const [msg,setMsg]=useState("");
  // Diesel admin local state
  const [lockForm,setLockForm]=useState({storeLoc:"",fromDate:"",toDate:"",reason:""});
  const [showAddLock,setShowAddLock]=useState(false);
  const [savingSetting,setSavingSetting]=useState(false);
  const handleAddUser=async()=>{if(!uf.email)return;if(uf.role==="Store Staff"&&!uf.store_location){setMsg("Error: Store Staff must have a store location assigned.");return;}setLoading(true);setMsg("");try{const result=await inviteUser(uf.email,uf.name,uf.role,uf.password);if(uf.role==="Store Staff"&&uf.store_location&&result.user){await db.updateProfile(result.user.id,{store_location:uf.store_location});}setMsg("User created! They can now sign in.");const pr=await db.getProfiles();setUsers(pr);setShowAddUser(false);setUf({name:"",email:"",password:"",role:"Viewer",store_location:""});}catch(e){setMsg("Error: "+e.message);}setLoading(false);};
  const handleAddGroup=async()=>{const n=newGrp.trim();if(!n)return;try{await saveVehicleGroups([...(vehicleGroups||[]),n]);setNewGrp("");setShowAddGrp(false);}catch(e){alert("Error: "+e.message);}};
  const handleRemoveGroup=async(g)=>{if(!confirm("Remove the group '"+g+"' from the list? Vehicles already tagged with it keep the tag, and the group reappears here until you reassign them on the Vehicles page."))return;try{await saveVehicleGroups((vehicleGroups||[]).filter(x=>x!==g));}catch(e){alert("Error: "+e.message);}};
  const handleRoleChange=async(uid,role)=>{try{await db.updateProfile(uid,{role});setUsers(users.map(u=>u.id===uid?{...u,role}:u));}catch(e){alert("Error: "+e.message);}};
  const handleStoreChange=async(uid,store)=>{try{await db.updateProfile(uid,{store_location:store||null});setUsers(users.map(u=>u.id===uid?{...u,store_location:store||null}:u));}catch(e){alert("Error: "+e.message);}};
  const handleAddLoc=async()=>{if(!newLoc.trim())return;try{await db.addLocation(newLoc.trim());setLocations([...locations,newLoc.trim()]);setNewLoc("");setShowAddLoc(false);}catch(e){alert("Error: "+e.message);}};
  const handleAddVT=async()=>{if(!newVT.trim())return;try{await db.addVendorType(newVT.trim());setVendorTypes([...vendorTypes,newVT.trim()]);setNewVT("");setShowAddVT(false);}catch(e){alert("Error: "+e.message);}};
  const handleSaveSetting=async(key,value)=>{
    setSavingSetting(true);
    try{await db.setAppSetting(key,value,user?.uid);setAppSettings(prev=>({...prev,[key]:value}));}
    catch(e){alert("Error: "+e.message);}
    setSavingSetting(false);
  };
  const handleAddLock=async()=>{
    if(!lockForm.fromDate||!lockForm.toDate){alert("From and To dates required");return;}
    if(lockForm.fromDate>lockForm.toDate){alert("From must be before To");return;}
    try{
      const row=await db.addDieselLock({store_location:lockForm.storeLoc||null,from_date:lockForm.fromDate,to_date:lockForm.toDate,reason:lockForm.reason||null,locked_by:user?.uid||null});
      if(row)setDieselLocks(prev=>[toLOCK(row),...prev]);
      setShowAddLock(false);setLockForm({storeLoc:"",fromDate:"",toDate:"",reason:""});
    }catch(e){alert("Error: "+e.message);}
  };
  const handleDeleteLock=async(id)=>{
    if(!confirm("Remove this lock?"))return;
    try{await db.deleteDieselLock(id);setDieselLocks(prev=>prev.filter(l=>l.id!==id));}
    catch(e){alert("Error: "+e.message);}
  };
  const isSA=user?.role==="Super Admin";
  const tabs=user?.role==="Store Staff"?["profile"]:isAdmin?["profile","users","locations","vehicle groups","vendor types","diesel",...(user?.role==="Super Admin"?["change history",...(imprestReady?["imprest approvals","zoho books"]:[])]:[])]:["profile","users",...(user?.role==="Audit"?["change history"]:[])];
  return(<div style={{maxWidth:800}}><div style={{display:"flex",gap:8,marginBottom:20,flexWrap:"wrap"}}>{tabs.map(t=>(<button key={t} onClick={()=>setTab(t)} style={{padding:"8px 20px",borderRadius:8,border:tab===t?`1.5px solid ${P}`:"1.5px solid #E0E0E0",background:tab===t?"#D0E2FF":"#fff",color:tab===t?P:"#525252",fontSize:13,fontWeight:600,cursor:"pointer",textTransform:"capitalize"}}>{t}</button>))}</div>
    {tab==="profile"&&(<div style={{maxWidth:480}}><h3 style={{fontSize:15,fontWeight:700,marginBottom:14}}>My Profile</h3><div style={{background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",padding:20}}><div style={{display:"flex",alignItems:"center",gap:14,marginBottom:20}}><div style={{width:52,height:52,borderRadius:"50%",background:`linear-gradient(135deg,${P},#6929C4)`,display:"flex",alignItems:"center",justifyContent:"center",color:"#fff",fontSize:18,fontWeight:700}}>{user.avatar}</div><div><div style={{fontSize:16,fontWeight:700}}>{user.name}</div><div style={{fontSize:12,color:"#8D8D8D"}}>{user.email}</div><Badge label={user.role}/></div></div><ProfileEditor user={user} setUser={(u)=>{setUser(u);setUsers(users.map(x=>x.id===u.id?u:x));}} /></div></div>)}
    {tab==="users"&&(<div><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}><h3 style={{fontSize:15,fontWeight:700,margin:0}}>Team Members</h3>{isSA&&<button onClick={()=>setShowAddUser(true)} style={{display:"flex",alignItems:"center",gap:5,padding:"8px 16px",borderRadius:9,background:P,color:"#fff",border:"none",fontSize:12,fontWeight:600,cursor:"pointer"}}><Plus size={15}/>Add User</button>}</div>
      <div style={{background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",overflow:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",minWidth:isSA?860:420}}><thead><tr style={{background:"#F4F4F4"}}>{["Name","Email","Role",isSA?"Location":"",isSA?"Actions":""].filter(Boolean).map(h=>(<th key={h} style={th}>{h}</th>))}</tr></thead><tbody>{users.map(u=>(<tr key={u.id}><td style={{...tc,fontWeight:600}}><div style={{display:"flex",alignItems:"center",gap:10}}><div style={{width:32,height:32,borderRadius:"50%",background:"#D0E2FF",display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,fontWeight:700,color:P}}>{u.avatar||"?"}</div>{u.name}</div></td><td style={tc}>{u.email}</td><td style={tc}><Badge label={u.role}/></td>{isSA&&<td style={tc}>{u.role==="Store Staff"?<select style={{...inp,width:150,padding:"5px 8px",fontSize:11,...((!u.store_location)?{borderColor:"#DA1E28"}:{})}} value={u.store_location||""} onChange={e=>handleStoreChange(u.id,e.target.value)}><option value="">-- pick store --</option>{locations.map(l=>(<option key={l} value={l}>{l}</option>))}</select>:<span style={{fontSize:11,color:"#8D8D8D"}}>All stores</span>}</td>}{isSA&&<td style={tc}><div style={{display:"flex",gap:6,alignItems:"center"}}><select style={{...inp,width:140,padding:"5px 8px",fontSize:11}} value={u.role} onChange={e=>handleRoleChange(u.id,e.target.value)}><option>Super Admin</option><option>Fleet Manager</option><option>Store Staff</option><option>Viewer</option><option>Audit</option><option>HQ Accounts</option><option>Senior Manager</option></select><button onClick={()=>setPwFor({u,pw:"",pw2:"",show:false,busy:false,msg:"",done:false})} style={{padding:"5px 10px",borderRadius:7,border:"1.5px solid #E0E0E0",background:"#fff",color:"#525252",fontSize:11,fontWeight:600,cursor:"pointer",whiteSpace:"nowrap"}}>Set password</button></div></td>}</tr>))}</tbody></table></div>
      {pwFor&&(<Modal title={"Set password - "+pwFor.u.name} onClose={()=>setPwFor(null)}>
        <div style={{fontSize:12,color:"#525252",marginBottom:12}}>{pwFor.u.email}{pwFor.u.store_location?" - "+pwFor.u.store_location:""}</div>
        {pwFor.done?<>
          <div style={{padding:"12px 14px",borderRadius:10,background:"#DEFBE6",color:"#0E6027",fontSize:13,marginBottom:12}}>Password changed for <b>{pwFor.u.name}</b>. Their new password is:
            <div style={{display:"flex",gap:8,alignItems:"center",marginTop:8,flexWrap:"wrap"}}><code style={{fontSize:16,fontWeight:700,padding:"4px 10px",background:"#fff",borderRadius:6,color:"#161616"}}>{pwFor.pw}</code>
              <button onClick={()=>{try{navigator.clipboard.writeText(pwFor.pw);}catch(e){}}} style={{padding:"5px 12px",borderRadius:7,border:"1.5px solid #24A148",background:"#fff",color:"#24A148",fontSize:12,fontWeight:600,cursor:"pointer"}}>Copy</button></div></div>
          <div style={{fontSize:12,color:"#525252",marginBottom:12}}>Give it to them privately, not in a group chat. They can change it themselves in Settings → Profile.</div>
          <div style={{display:"flex",justifyContent:"flex-end"}}><button onClick={()=>setPwFor(null)} style={{padding:"9px 20px",borderRadius:8,border:"none",background:P,color:"#fff",fontSize:13,fontWeight:600,cursor:"pointer"}}>Done</button></div>
        </>:<>
          <Field label="New password (at least 8 characters)"><div style={{display:"flex",gap:6}}>
            <input style={{...inp,flex:1}} type={pwFor.show?"text":"password"} autoComplete="new-password" value={pwFor.pw} onChange={e=>setPwFor({...pwFor,pw:e.target.value,msg:""})}/>
            <button onClick={()=>setPwFor({...pwFor,show:!pwFor.show})} style={{padding:"0 12px",borderRadius:8,border:"1.5px solid #E0E0E0",background:"#fff",color:"#525252",fontSize:12,fontWeight:600,cursor:"pointer"}}>{pwFor.show?"Hide":"Show"}</button>
            <button onClick={()=>{const p=genPw();setPwFor({...pwFor,pw:p,pw2:p,show:true,msg:""});}} style={{padding:"0 12px",borderRadius:8,border:"1.5px solid "+P,background:"#D0E2FF",color:P,fontSize:12,fontWeight:600,cursor:"pointer"}}>Generate</button>
          </div></Field>
          <Field label="Type it again"><input style={inp} type={pwFor.show?"text":"password"} autoComplete="new-password" value={pwFor.pw2} onChange={e=>setPwFor({...pwFor,pw2:e.target.value,msg:""})}/></Field>
          <div style={{fontSize:11,color:"#8D8D8D",marginBottom:10}}>This replaces their current password straight away. Anyone already logged in on their phone stays logged in until they log out.</div>
          {pwFor.msg&&<div style={{padding:10,borderRadius:8,background:"#FFF1F1",color:"#A2191F",fontSize:12,marginBottom:10}}>{pwFor.msg}</div>}
          <div style={{display:"flex",gap:10,justifyContent:"flex-end"}}>
            <button onClick={()=>setPwFor(null)} style={{padding:"9px 20px",borderRadius:8,border:"1.5px solid #E0E0E0",background:"#fff",color:"#525252",fontSize:13,fontWeight:600,cursor:"pointer"}}>Cancel</button>
            <button onClick={savePw} disabled={pwFor.busy} style={{padding:"9px 20px",borderRadius:8,border:"none",background:pwFor.busy?"#C6C6C6":P,color:"#fff",fontSize:13,fontWeight:600,cursor:"pointer"}}>{pwFor.busy?"Saving...":"Set password"}</button>
          </div>
        </>}
      </Modal>)}
      {showAddUser&&(<Modal title="Add Team Member" onClose={()=>setShowAddUser(false)}><Field label="Full Name *"><input style={inp} placeholder="e.g. John Doe" value={uf.name} onChange={e=>setUf({...uf,name:e.target.value})}/></Field><Field label="Email *"><input style={inp} type="email" placeholder="john@micmakin.com" value={uf.email} onChange={e=>setUf({...uf,email:e.target.value})}/></Field><Field label="Password *"><input style={inp} type="text" placeholder="Temporary password" value={uf.password} onChange={e=>setUf({...uf,password:e.target.value})}/></Field><Field label="Role"><select style={inp} value={uf.role} onChange={e=>setUf({...uf,role:e.target.value})}><option>Super Admin</option><option>Fleet Manager</option><option>Store Staff</option><option>Viewer</option><option>Audit</option><option>HQ Accounts</option><option>Senior Manager</option></select></Field>{uf.role==="Store Staff"&&<Field label="Store Location *"><select style={inp} value={uf.store_location||""} onChange={e=>setUf({...uf,store_location:e.target.value})}><option value="">-- Select Store --</option>{locations.map(l=>(<option key={l} value={l}>{l}</option>))}</select></Field>}{msg&&<div style={{padding:10,borderRadius:8,background:msg.startsWith("Error")?"#DA1E2818":"#24A14818",color:msg.startsWith("Error")?"#DA1E28":"#24A148",fontSize:12,marginBottom:10}}>{msg}</div>}<div style={{display:"flex",gap:10,justifyContent:"flex-end"}}><button onClick={()=>setShowAddUser(false)} style={{padding:"9px 20px",borderRadius:8,border:"1.5px solid #E0E0E0",background:"#fff",color:"#525252",fontSize:13,fontWeight:600,cursor:"pointer"}}>Cancel</button><button onClick={handleAddUser} disabled={!uf.email||!uf.password||loading} style={{padding:"9px 20px",borderRadius:8,border:"none",background:(uf.email&&uf.password&&!loading)?P:"#C6C6C6",color:"#fff",fontSize:13,fontWeight:600,cursor:(uf.email&&uf.password&&!loading)?"pointer":"not-allowed"}}>{loading?"Creating...":"Create User"}</button></div></Modal>)}
    </div>)}
    {tab==="locations"&&(<div><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}><h3 style={{fontSize:15,fontWeight:700,margin:0}}>Locations</h3><button onClick={()=>setShowAddLoc(true)} style={{display:"flex",alignItems:"center",gap:5,padding:"8px 16px",borderRadius:9,background:P,color:"#fff",border:"none",fontSize:12,fontWeight:600,cursor:"pointer"}}><Plus size={15}/>Add Location</button></div>
      <div style={{display:"flex",flexWrap:"wrap",gap:8}}>{locations.map((l,i)=>(<div key={i} style={{display:"flex",alignItems:"center",gap:8,padding:"8px 14px",background:"#fff",borderRadius:8,border:"1px solid #E8ECF1"}}><span style={{fontSize:13}}>{l}</span></div>))}</div>
      {showAddLoc&&(<Modal title="Add Location" onClose={()=>setShowAddLoc(false)}><Field label="Location Name *"><input style={inp} placeholder="e.g. Lagos HQ" value={newLoc} onChange={e=>setNewLoc(e.target.value)}/></Field><div style={{display:"flex",gap:10,justifyContent:"flex-end"}}><button onClick={()=>setShowAddLoc(false)} style={{padding:"9px 20px",borderRadius:8,border:"1.5px solid #E0E0E0",background:"#fff",color:"#525252",fontSize:13,fontWeight:600,cursor:"pointer"}}>Cancel</button><button onClick={handleAddLoc} disabled={!newLoc.trim()} style={{padding:"9px 20px",borderRadius:8,border:"none",background:newLoc.trim()?P:"#C6C6C6",color:"#fff",fontSize:13,fontWeight:600,cursor:newLoc.trim()?"pointer":"not-allowed"}}>Add</button></div></Modal>)}
    </div>)}
    {tab==="vehicle groups"&&(<div><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}><h3 style={{fontSize:15,fontWeight:700,margin:0}}>Vehicle Groups</h3><button onClick={()=>setShowAddGrp(true)} style={{display:"flex",alignItems:"center",gap:5,padding:"8px 16px",borderRadius:9,background:P,color:"#fff",border:"none",fontSize:12,fontWeight:600,cursor:"pointer"}}><Plus size={15}/>Add Group</button></div>
      <div style={{fontSize:12,color:"#8D8D8D",marginBottom:14}}>Tag vehicles on the Vehicles page (tick several and use "Assign to group"), then filter Reports by group.</div>
      <div style={{display:"flex",flexWrap:"wrap",gap:8}}>{(vehicleGroups||[]).map(g=>(<div key={g} style={{display:"flex",alignItems:"center",gap:10,padding:"8px 14px",background:"#fff",borderRadius:8,border:"1px solid #E8ECF1"}}><span style={{fontSize:13,fontWeight:600}}>{g}</span><button onClick={()=>handleRemoveGroup(g)} style={{background:"none",border:"none",color:"#DA1E28",fontSize:11,cursor:"pointer",fontWeight:600}}>Remove</button></div>))}</div>
      {(vehicleGroups||[]).length===0&&<div style={{padding:20,textAlign:"center",color:"#8D8D8D",fontSize:13}}>No groups yet. Add one to start tagging vehicles.</div>}
      {showAddGrp&&(<Modal title="Add Vehicle Group" onClose={()=>setShowAddGrp(false)}><Field label="Group Name *"><input style={inp} placeholder="e.g. Operations" value={newGrp} onChange={e=>setNewGrp(e.target.value)}/></Field><div style={{display:"flex",gap:10,justifyContent:"flex-end"}}><button onClick={()=>setShowAddGrp(false)} style={{padding:"9px 20px",borderRadius:8,border:"1.5px solid #E0E0E0",background:"#fff",color:"#525252",fontSize:13,fontWeight:600,cursor:"pointer"}}>Cancel</button><button onClick={handleAddGroup} disabled={!newGrp.trim()} style={{padding:"9px 20px",borderRadius:8,border:"none",background:newGrp.trim()?P:"#C6C6C6",color:"#fff",fontSize:13,fontWeight:600,cursor:newGrp.trim()?"pointer":"not-allowed"}}>Add</button></div></Modal>)}
    </div>)}
    {tab==="vendor types"&&(<div><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}><h3 style={{fontSize:15,fontWeight:700,margin:0}}>Vendor Types</h3><button onClick={()=>setShowAddVT(true)} style={{display:"flex",alignItems:"center",gap:5,padding:"8px 16px",borderRadius:9,background:P,color:"#fff",border:"none",fontSize:12,fontWeight:600,cursor:"pointer"}}><Plus size={15}/>Add Type</button></div>
      <div style={{display:"flex",flexWrap:"wrap",gap:8}}>{vendorTypes.map((t,i)=>(<div key={i} style={{display:"flex",alignItems:"center",gap:8,padding:"8px 14px",background:"#fff",borderRadius:8,border:"1px solid #E8ECF1"}}><span style={{fontSize:13}}>{t}</span></div>))}</div>
      {vendorTypes.length===0&&<div style={{padding:20,textAlign:"center",color:"#8D8D8D",fontSize:13}}>No vendor types yet. Add types like "Diesel Supplier", "Mechanic", "Parts Dealer".</div>}
      {showAddVT&&(<Modal title="Add Vendor Type" onClose={()=>setShowAddVT(false)}><Field label="Type Name *"><input style={inp} placeholder="e.g. Diesel Supplier" value={newVT} onChange={e=>setNewVT(e.target.value)}/></Field><div style={{display:"flex",gap:10,justifyContent:"flex-end"}}><button onClick={()=>setShowAddVT(false)} style={{padding:"9px 20px",borderRadius:8,border:"1.5px solid #E0E0E0",background:"#fff",color:"#525252",fontSize:13,fontWeight:600,cursor:"pointer"}}>Cancel</button><button onClick={handleAddVT} disabled={!newVT.trim()} style={{padding:"9px 20px",borderRadius:8,border:"none",background:newVT.trim()?P:"#C6C6C6",color:"#fff",fontSize:13,fontWeight:600,cursor:newVT.trim()?"pointer":"not-allowed"}}>Add</button></div></Modal>)}
    </div>)}
    {tab==="change history"&&<ChangeHistoryPanel/>}
    {tab==="imprest approvals"&&<ImprestChainPanel chain={imprestChain} setChain={setImprestChain}/>}
    {tab==="zoho books"&&<ZohoImprestPanel appSettings={appSettings} saveSetting={handleSaveSetting}/>}
    {tab==="diesel"&&isAdmin&&(<div>
      <h3 style={{fontSize:15,fontWeight:700,margin:"0 0 14px"}}>Diesel Entry Settings</h3>
      <div style={{background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",padding:20,marginBottom:18}}>
        <div style={{marginBottom:18}}>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:6}}>
            <div>
              <div style={{fontSize:13,fontWeight:600}}>Auto-lock days</div>
              <div style={{fontSize:11,color:"#8D8D8D",marginTop:2}}>How many days back staff can still enter or edit. 0 = today only. Older entries lock automatically.</div>
            </div>
            <input type="number" min="0" max="30" value={appSettings?.diesel_auto_lock_days??1} onChange={e=>{const v=parseInt(e.target.value)||0;handleSaveSetting("diesel_auto_lock_days",v);}} disabled={savingSetting} style={{width:70,padding:"7px 10px",borderRadius:7,border:"1px solid #E0E0E0",fontSize:14,fontWeight:600,textAlign:"center"}}/>
          </div>
        </div>
        <div style={{borderTop:"1px solid #F4F4F4",paddingTop:14,marginBottom:18}}>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
            <div>
              <div style={{fontSize:13,fontWeight:600}}>Require photo for backdated entries</div>
              <div style={{fontSize:11,color:"#8D8D8D",marginTop:2}}>When ON, generator photo is mandatory if entry is for a past date.</div>
            </div>
            <button onClick={()=>handleSaveSetting("diesel_require_photo_backdated",!(appSettings?.diesel_require_photo_backdated!==false))} disabled={savingSetting} style={{width:46,height:26,borderRadius:13,border:"none",background:appSettings?.diesel_require_photo_backdated!==false?"#24A148":"#C6C6C6",position:"relative",cursor:"pointer",transition:"background 0.2s"}}>
              <div style={{position:"absolute",top:2,left:appSettings?.diesel_require_photo_backdated!==false?22:2,width:22,height:22,borderRadius:"50%",background:"#fff",transition:"left 0.2s",boxShadow:"0 1px 3px rgba(0,0,0,0.2)"}}/>
            </button>
          </div>
        </div>
        <div style={{borderTop:"1px solid #F4F4F4",paddingTop:14}}>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
            <div>
              <div style={{fontSize:13,fontWeight:600}}>Edit window (minutes)</div>
              <div style={{fontSize:11,color:"#8D8D8D",marginTop:2}}>After a staff member submits a log, they can edit it for this many minutes. After that, only Fleet Manager / Super Admin can change it. Default 60.</div>
            </div>
            <input type="number" min="0" max="1440" value={appSettings?.diesel_edit_window_minutes??60} onChange={e=>{const v=parseInt(e.target.value)||0;handleSaveSetting("diesel_edit_window_minutes",v);}} disabled={savingSetting} style={{width:80,padding:"7px 10px",borderRadius:7,border:"1px solid #E0E0E0",fontSize:14,fontWeight:600,textAlign:"center"}}/>
          </div>
        </div>
      </div>

      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
        <h4 style={{fontSize:14,fontWeight:700,margin:0}}>Manual Date Locks</h4>
        <button onClick={()=>setShowAddLock(true)} style={{display:"flex",alignItems:"center",gap:5,padding:"7px 14px",borderRadius:8,background:"#DA1E28",color:"#fff",border:"none",fontSize:12,fontWeight:600,cursor:"pointer"}}><Plus size={14}/>Add Lock</button>
      </div>
      <div style={{background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",overflow:"hidden"}}>
        {(dieselLocks||[]).length===0?<div style={{padding:24,textAlign:"center",color:"#8D8D8D",fontSize:13}}>No manual locks. Auto-lock applies based on days setting above.</div>
        :<table style={{width:"100%",borderCollapse:"collapse"}}><thead><tr style={{background:"#F4F4F4"}}>{["Period","Store","Reason","Created","Actions"].map(h=>(<th key={h} style={th}>{h}</th>))}</tr></thead>
        <tbody>{dieselLocks.map(l=>(<tr key={l.id}><td style={tc}><div>{l.fromDate}</div><div style={{fontSize:10,color:"#8D8D8D"}}>to {l.toDate}</div></td><td style={tc}>{l.storeLoc||<span style={{color:"#8D8D8D",fontStyle:"italic"}}>All stores</span>}</td><td style={tc}>{l.reason||"-"}</td><td style={{...tc,fontSize:11,color:"#8D8D8D"}}>{l.createdAt?new Date(l.createdAt).toLocaleDateString():"-"}</td><td style={tc}><button onClick={()=>handleDeleteLock(l.id)} style={{padding:"4px 10px",borderRadius:5,border:"1px solid #FFD7DA",background:"#FFF1F1",color:"#DA1E28",cursor:"pointer",fontSize:11,fontWeight:600}}>Remove</button></td></tr>))}</tbody></table>}
      </div>

      {showAddLock&&(<Modal title="Add Manual Lock" onClose={()=>setShowAddLock(false)}>
        <Field label="Store Location"><select style={inp} value={lockForm.storeLoc} onChange={e=>setLockForm({...lockForm,storeLoc:e.target.value})}><option value="">All stores</option>{(locations||[]).map(l=>(<option key={l} value={l}>{l}</option>))}</select></Field>
        <Field label="From Date *"><input type="date" style={inp} value={lockForm.fromDate} onChange={e=>setLockForm({...lockForm,fromDate:e.target.value})}/></Field>
        <Field label="To Date *"><input type="date" style={inp} value={lockForm.toDate} onChange={e=>setLockForm({...lockForm,toDate:e.target.value})}/></Field>
        <Field label="Reason"><input style={inp} placeholder="e.g. Month-end close" value={lockForm.reason} onChange={e=>setLockForm({...lockForm,reason:e.target.value})}/></Field>
        <div style={{display:"flex",gap:10,justifyContent:"flex-end"}}>
          <button onClick={()=>setShowAddLock(false)} style={{padding:"9px 20px",borderRadius:8,border:"1.5px solid #E0E0E0",background:"#fff",color:"#525252",fontSize:13,fontWeight:600,cursor:"pointer"}}>Cancel</button>
          <button onClick={handleAddLock} disabled={!lockForm.fromDate||!lockForm.toDate} style={{padding:"9px 20px",borderRadius:8,border:"none",background:(lockForm.fromDate&&lockForm.toDate)?"#DA1E28":"#C6C6C6",color:"#fff",fontSize:13,fontWeight:600,cursor:(lockForm.fromDate&&lockForm.toDate)?"pointer":"not-allowed"}}>Add Lock</button>
        </div>
      </Modal>)}
    </div>)}
  </div>);
}

// ============================================
// DIESEL LOG PAGE - Daily Staff Input
// ============================================
function DieselLogPage({generators,setGenerators,dieselReadings,setDieselReadings,dieselDistributions,setDieselDistributions,dieselPurchases,dieselStock,user,locations,odoLog,setOdoLog,genBaselines,setGenBaselines,nepaPeriodLogs,setNepaPeriodLogs,dieselLocks,appSettings,vehicles,dieselTransfers,setDieselTransfers,powerPeriods,setPowerPeriods,powerReady,storeTransfersReady,pansReady,meterChanges,meterChangesReady}){
  const [pageTab,setPageTab]=useState("daily"); // daily | nepa
  const [step,setStep]=useState("select"); // select | input | review | done
  const [selGen,setSelGen]=useState("");
  const [editingId,setEditingId]=useState(null); // id of reading being edited (null = new)
  const todayStr=new Date().toISOString().split("T")[0];
  const [entryDate,setEntryDate]=useState(todayStr);
  const [inputMode,setInputMode]=useState("photo"); // photo | manual
  const [photo,setPhoto]=useState(null);
  const [preview,setPreview]=useState("");
  const [analyzing,setAnalyzing]=useState(false);
  const [saving,setSaving]=useState(false);
  const [msg,setMsg]=useState("");
  const [aiNotes,setAiNotes]=useState("");
  // Generator reading fields
  const [hoursOpening,setHoursOpening]=useState("");
  const [hoursClosing,setHoursClosing]=useState("");
  const [dieselLevel,setDieselLevel]=useState("");
  const [dieselAdded,setDieselAdded]=useState("");
  // Diesel level (tank) photo
  const [tankPhoto,setTankPhoto]=useState(null);
  const [tankPreview,setTankPreview]=useState("");
  // Bread batches (ovens only)
  const [batches,setBatches]=useState("");
  const [pans,setPans]=useState("");   // pans fired with the oven's diesel (20261015_oven_pans.sql)
  // NEPA fields
  const [nepaMode,setNepaMode]=useState("manual"); // photo | manual
  const [nepaHours,setNepaHours]=useState("");
  const [nepaPhoto,setNepaPhoto]=useState(null);
  const [nepaPreview,setNepaPreview]=useState("");
  const [nepaMeterOpen,setNepaMeterOpen]=useState("");
  const [nepaMeterClose,setNepaMeterClose]=useState("");
  const [nepaAnalyzing,setNepaAnalyzing]=useState(false);
  const [notes,setNotes]=useState("");
  // Second generator support
  const [hasSecondGen,setHasSecondGen]=useState(false);
  const [showHistory,setShowHistory]=useState(false);
  // One tank, two or more generators (sharedTankGens): logged together
  const [tankGens,setTankGens]=useState([]);     // generator ids being logged together ([] = one asset at a time)
  const [tankStore,setTankStore]=useState("");
  const [tankRows,setTankRows]=useState({});     // genId -> {open, close, off, photo, preview}
  const [tankEdit,setTankEdit]=useState(false);  // a reading of that day was already saved

  const userStore=user?.store_location||"";
  const isStoreStaff=user?.role==="Store Staff";
  const isAdmin=user?.role==="Super Admin"||user?.role==="Fleet Manager";
  const readOnly=isReadOnlyRole(user);
  const storeGens=isStoreStaff?generators.filter(g=>g.loc===userStore):generators;
  const autoLockDays=Number(appSettings?.diesel_auto_lock_days??1);
  const requirePhotoBackdated=appSettings?.diesel_require_photo_backdated!==false;
  const editWindowMinutes=Number(appSettings?.diesel_edit_window_minutes??60);

  // Edit-window check: store staff can only edit their own entry within N minutes
  // of submission (default 60). Admin / Fleet Manager bypass. Returns {canEdit, reason}.
  const checkEditWindow=(entry)=>{
    if(isAdmin)return{canEdit:true};
    if(!entry||!entry.createdAt)return{canEdit:true}; // safety: no timestamp → allow
    const elapsedMin=(Date.now()-new Date(entry.createdAt).getTime())/60000;
    if(elapsedMin>editWindowMinutes){
      return{canEdit:false,reason:`Edit window expired (submitted ${Math.round(elapsedMin)}min ago). Contact a Fleet Manager or Super Admin.`};
    }
    return{canEdit:true,remainingMin:Math.max(0,Math.round(editWindowMinutes-elapsedMin))};
  };

  // Lock check: returns {locked:boolean, reason:string}
  const checkDateLock=(dateStr,storeLoc)=>{
    if(isAdmin)return{locked:false};
    if(!dateStr)return{locked:false};
    if(dateStr>todayStr)return{locked:true,reason:"Future dates not allowed"};
    // Auto-lock window
    const today=new Date(todayStr);const entry=new Date(dateStr);
    const diffDays=Math.round((today-entry)/86400000);
    if(diffDays>autoLockDays)return{locked:true,reason:`Auto-locked (older than ${autoLockDays} day${autoLockDays===1?"":"s"})`};
    // Manual locks
    const manualLock=(dieselLocks||[]).find(l=>(!l.storeLoc||l.storeLoc===storeLoc)&&dateStr>=l.fromDate&&dateStr<=l.toDate);
    if(manualLock)return{locked:true,reason:manualLock.reason||"Locked by admin"};
    return{locked:false};
  };

  const dateReadings=dieselReadings.filter(r=>r.date===entryDate&&r.storeLoc===(isStoreStaff?userStore:r.storeLoc));
  const todayReadings=dieselReadings.filter(r=>r.date===todayStr&&r.storeLoc===(isStoreStaff?userStore:r.storeLoc));
  const alreadySubmitted=(genId)=>dateReadings.some(r=>r.generatorId===genId&&r.id!==editingId);
  const existingForGenDate=(genId)=>dateReadings.find(r=>r.generatorId===genId);
  const isBackdated=entryDate!==todayStr;
  const lockInfo=checkDateLock(entryDate,isStoreStaff?userStore:(generators.find(g=>g.id===selGen)?.loc||""));

  // Get the previous reading RELATIVE TO THE ENTRY DATE (not just the latest
  // overall) — critical for backdating: entering June 9 must use June 8's
  // closing, even if June 10 was already logged.
  const getPrevReading=(genId)=>{
    const prev=dieselReadings.filter(r=>r.generatorId===genId&&r.date<entryDate).sort((a,b)=>b.date.localeCompare(a.date));
    return prev[0]||null;
  };
  // What a reading on the entry date opens at: the generator's last closing, or
  // the new figure when its hour meter was changed since (meterChangeFor).
  const openingOf=(genId)=>{const prev=getPrevReading(genId);const change=meterChangeFor(meterChanges,genId,entryDate,prev?.date);
    return{value:change?change.newReading:(prev?.genHoursClosing??null),change,prev};};
  // days the meter has had to run since that opening (the change's own day counts as one)
  const openGap=(o)=>{const d=(a,b)=>Math.round((new Date(b+"T00:00:00Z")-new Date(a+"T00:00:00Z"))/864e5);
    return o.change?d(o.change.date,entryDate)+1:o.prev?.date?Math.max(1,d(o.prev.date,entryDate)):1;};
  const openFrom=(o)=>o.change?`Meter changed ${fmtDayLabel(o.change.date)}: starts at ${o.change.newReading.toLocaleString()} (last logged ${o.change.oldReading!=null?o.change.oldReading.toLocaleString():"-"}) - not editable`:null;
  const meterAdvice=(name)=>meterChangesReady?(isAdmin?` If the meter was repaired, replaced or reset, record it first: Generators -> ${name} -> Meter changed.`:" If the meter was repaired, replaced or reset, send a photo of it to the Fleet Manager, who can record it as Meter changed."):" If the meter was replaced, ask an admin.";
  // The store's generators share one tank (tankKeyFn): the level a reading is
  // measured from is the tank's latest earlier reading, whichever generator it
  // was logged on. The hour meter still comes from the generator's own
  // (getPrevReading).
  const tankK=tankKeyFn(generators);
  const tankOfGen=(genId)=>tankK(genId,(generators.find(x=>x.id===genId)||{}).loc);
  const rdTank=r=>r.tank||tankK(r.generatorId,r.storeLoc);
  const getPrevTankReading=(genId)=>{const k=tankOfGen(genId);
    return dieselReadings.filter(r=>rdTank(r)===k&&r.date<entryDate).sort((a,b)=>b.date.localeCompare(a.date)||String(b.createdAt||"").localeCompare(String(a.createdAt||"")))[0]||null;};
  // the tank's other readings already saved for the entry date (the store's other generator)
  const sameDayTank=(genId)=>{const k=tankOfGen(genId);return dieselReadings.filter(r=>rdTank(r)===k&&r.date===entryDate&&r.generatorId!==genId&&r.id!==editingId);};

  // Get baseline for a generator
  const getBaseline=(genId)=>{
    const bl=genBaselines?.find(b=>b.generator_id===genId);
    return bl?.avg_litres_per_hour||null;
  };

  // Analyze generator meter photo
  const analyzeGenPhoto=async(base64)=>{
    setAnalyzing(true);setMsg("Analyzing generator meter...");
    try{
      const imgData=base64.split(",")[1];
      const mediaType=base64.startsWith("data:image/png")?"image/png":"image/jpeg";
      const resp=await fetch("https://api.anthropic.com/v1/messages",{
        method:"POST",headers:{"Content-Type":"application/json","anthropic-dangerous-direct-browser-access":"true"},
        body:JSON.stringify({
          model:"claude-sonnet-4-20250514",max_tokens:500,
          messages:[{role:"user",content:[
            {type:"image",source:{type:"base64",media_type:mediaType,data:imgData}},
            {type:"text",text:"This is a generator control panel display (commonly DCP-10 or similar). Extract ALL visible readings. These displays typically show: frequency (Hz), RPM, and run hours (labeled Kh, kh, h, or hrs). The run hours reading is the most important one.\n\nReply in JSON only, no markdown backticks:\n{\"readings\": [{\"type\": \"hours\" or \"rpm\" or \"frequency\" or \"voltage\" or \"fuel_level\", \"value\": number, \"unit\": string, \"confidence\": \"high\" or \"medium\" or \"low\"}], \"primary_hours\": number, \"fuel_gauge_percent\": number or null, \"notes\": string}\n\nIMPORTANT: Kh means kilohours (multiply the displayed value by 1000 to get total hours). For example 13.49 Kh = 13490 hours, 18.88 Kh = 18880 hours. If the unit is just h or hrs, the value IS the hours directly. Always return primary_hours as the TOTAL hours (already converted if Kh). If you see a fuel gauge bar, estimate the fill level as a percentage (0-100). If display is off or unreadable, set primary_hours to 0."}
          ]}]
        })
      });
      const data=await resp.json();
      const txt=data.content?.[0]?.text||"";
      try{
        const clean=txt.replace(/```json|```/g,"").trim();
        const parsed=JSON.parse(clean);
        const hrs=parsed.primary_hours||0;
        setHoursClosing(String(hrs));
        // Auto-fill opening from previous reading
        const opn=openingOf(selGen).value;
        if(opn!=null){setHoursOpening(String(opn));}
        // Fuel gauge
        if(parsed.fuel_gauge_percent!=null){
          const g=generators.find(x=>x.id===selGen);
          const tank=g?.tank||0;
          if(tank>0)setDieselLevel(String(Math.round(tank*parsed.fuel_gauge_percent/100)));
        }
        const allR=(parsed.readings||[]).map(r=>r.value+" "+r.unit+" ("+r.type+")").join(", ");
        setAiNotes(allR+(parsed.notes?" | "+parsed.notes:""));
        setMsg(hrs>0?"Readings detected! Please verify and continue.":"Could not read clearly - please enter manually.");
      }catch{setMsg("Could not parse - please enter readings manually.");setAiNotes(txt);setInputMode("manual");}
    }catch(e){setMsg("Analysis failed: "+e.message);setInputMode("manual");}
    setAnalyzing(false);
  };

  // Analyze NEPA meter photo
  const analyzeNepaPhoto=async(base64)=>{
    setNepaAnalyzing(true);
    try{
      const imgData=base64.split(",")[1];
      const mediaType=base64.startsWith("data:image/png")?"image/png":"image/jpeg";
      const resp=await fetch("https://api.anthropic.com/v1/messages",{
        method:"POST",headers:{"Content-Type":"application/json","anthropic-dangerous-direct-browser-access":"true"},
        body:JSON.stringify({
          model:"claude-sonnet-4-20250514",max_tokens:300,
          messages:[{role:"user",content:[
            {type:"image",source:{type:"base64",media_type:mediaType,data:imgData}},
            {type:"text",text:"This is an electricity/NEPA/power meter. Read the current kWh or unit reading displayed. Reply in JSON only, no markdown:\n{\"reading\": number, \"unit\": \"kWh\", \"confidence\": \"high\" or \"medium\" or \"low\", \"notes\": string}"}
          ]}]
        })
      });
      const data=await resp.json();
      const txt=data.content?.[0]?.text||"";
      try{
        const clean=txt.replace(/```json|```/g,"").trim();
        const parsed=JSON.parse(clean);
        setNepaMeterClose(String(parsed.reading||""));
        const prev=getPrevReading(selGen);
        if(prev&&prev.nepaMeterClosing){setNepaMeterOpen(String(prev.nepaMeterClosing));}
      }catch{}
    }catch{}
    setNepaAnalyzing(false);
  };

  const handleGenPhoto=async(e)=>{
    const file=e.target.files?.[0];if(!file)return;
    setPhoto(file);setMsg("");setAiNotes("");
    const reader=new FileReader();
    reader.onload=(ev)=>{setPreview(ev.target.result);analyzeGenPhoto(ev.target.result);};
    reader.readAsDataURL(file);
  };

  const handleNepaPhotoCapture=async(e)=>{
    const file=e.target.files?.[0];if(!file)return;
    setNepaPhoto(file);
    const reader=new FileReader();
    reader.onload=(ev)=>{setNepaPreview(ev.target.result);analyzeNepaPhoto(ev.target.result);};
    reader.readAsDataURL(file);
  };

  const handleTankPhoto=async(e)=>{
    const file=e.target.files?.[0];if(!file)return;
    setTankPhoto(file);
    const reader=new FileReader();
    reader.onload=(ev)=>{setTankPreview(ev.target.result);};
    reader.readAsDataURL(file);
  };

  // Calculate theoretical consumption
  const calcTheoretical=()=>{
    const hrsRun=parseFloat(hoursClosing)-parseFloat(hoursOpening);
    if(isNaN(hrsRun)||hrsRun<=0)return null;
    const baseline=getBaseline(selGen);
    const g=generators.find(x=>x.id===selGen);
    if(isKhGen(g))return null;   // a 10-hour-step meter: checked by month, not per day
    const rate=baseline||(g?.tank?g.tank/10:15);
    return hrsRun*rate;
  };

  // Save the daily reading
  const handleSave=async()=>{
    if(!selGen)return;
    // Lock check
    if(lockInfo.locked){setMsg("Cannot save: "+lockInfo.reason);return;}
    // Edit-window check: store staff can only edit within N min of submission
    if(editingId){
      const existing=dieselReadings.find(r=>r.id===editingId);
      const ed=checkEditWindow(existing);
      if(!ed.canEdit){setMsg("Cannot save: "+ed.reason);return;}
    }
    // Require photo for backdated entries (if toggle on)
    if(isBackdated&&requirePhotoBackdated&&!photo&&!editingId){setMsg("A generator photo is required for backdated entries.");return;}
    // Acceptance-gated diesel received: a delivery on this date the store hasn't
    // ACCEPTED yet is NOT counted in this reading. Warn so staff don't silently
    // omit received diesel (which would skew consumption / flag a discrepancy).
    {
      const sForAdd=(generators.find(x=>x.id===selGen)?.loc)||userStore||"";
      const pend=(dieselDistributions||[]).filter(d=>d.storeLoc===sForAdd&&d.date===entryDate&&!d.confirmed);
      if(pend.length){
        const pl=pend.reduce((s,d)=>s+(d.litres||0),0);
        if(!confirm(`${pl.toLocaleString()} L was delivered to your store on ${entryDate} but has not been accepted yet, so it will NOT be added to this reading. Tap the green Accept button to include it.\n\nSave the reading without it anyway?`))return;
      }
      // Missed-day guard: saving a reading whose PREVIOUS reading is more than
      // one day back lumps several days of usage into one row, and any diesel
      // delivered on the skipped day(s) is never counted by any reading (no
      // reading exists on the delivery's date) — it then shows up as a phantom
      // discrepancy. Two stores hit exactly this on 2026-07-06.
      if(!editingId){
        const gPrev=getPrevTankReading(selGen);
        if(gPrev){
          const gapDays=Math.round((new Date(entryDate)-new Date(gPrev.date))/86400000);
          if(gapDays>1){
            const gapDists=(dieselDistributions||[]).filter(d=>d.storeLoc===sForAdd&&d.date>gPrev.date&&d.date<entryDate);
            const gapL=gapDists.reduce((s,d)=>s+(d.litres||0),0);
            let m=`The last reading for this tank was ${gPrev.date} — you are skipping ${gapDays-1} day(s). This entry will lump ${gapDays} days of usage into one reading.`;
            if(gapL>0)m+=`\n\nIMPORTANT: ${gapL.toLocaleString()} L was delivered on the skipped day(s) and will NOT be counted anywhere. Log the missed day(s) first (change the Reading Date at the top) and accept the delivery there.`;
            else m+=`\n\nBetter: log the missed day(s) first using the Reading Date picker.`;
            if(!confirm(m+`\n\nSave this reading anyway?`))return;
          }
        }
        // Per GENERATOR: the tank check above passes when the store's OTHER
        // generator was logged, yet a generator skipped for a day still lumps
        // its hours onto its next reading, while the tank's drop on the skipped
        // day was booked on the other generator's reading. Akure 1 Generator 2,
        // not logged 20 Oct 2026: its 28 h landed on 21 Oct ("used less" +258 L)
        // and 20 Oct's 260 L drop sat on Generator 1's 0 h reading. Its meter
        // moving since its own last reading means it MAY have run on those days.
        const own=getPrevReading(selGen);
        const ownGap=own?Math.round((new Date(entryDate)-new Date(own.date))/86400000):0;
        const ranH=(own?.genHoursClosing!=null&&!openingOf(selGen).change)?(parseFloat(hoursClosing)-own.genHoursClosing)*meterScaleOf(generators.find(x=>x.id===selGen)):NaN;
        if(own&&ownGap>1&&gPrev&&gPrev.date>own.date&&ranH>0){
          const gName=(generators.find(x=>x.id===selGen)||{}).name||"This generator";
          const oName=(generators.find(x=>x.id===gPrev.generatorId)||{}).name||"the other generator";
          const sk=ownGap-1,days=sk>1?`the ${sk} skipped days`:"the skipped day";
          const h=(Math.round(ranH*100)/100).toLocaleString();
          if(!confirm(`${gName} was last logged on ${own.date} (${sk} day${sk>1?"s":""} skipped), but the tank was read since then on ${oName}'s reading. ${gName}'s hour meter has moved ${h} h since ${own.date}.\n\nIf ${gName} ran on ${days}, all ${h} h will count on ${entryDate}, while the diesel it burned was already taken off the tank on ${days} - this reading will look like it used too little, and ${sk>1?"those days":"that day"} too much.\n\nBetter: log ${gName} for ${days} first (change the Reading Date at the top). If it did not run on ${days}, save anyway.\n\nSave this reading anyway?`))return;
        }
      }
    }
    setSaving(true);setMsg("");
    try{
      const g=generators.find(x=>x.id===selGen);
      // a panel that counts in thousands of hours (Akure 4): hours = typed difference x 1000
      const sc=meterScaleOf(g),kh=sc>1;
      // One reading per asset per day: a second one double-counts that day's
      // diesel. The 2026-10-01 sweep found 6, saved 1 minute to 2 days apart --
      // Save tapped again after it had already worked, or a second phone holding
      // stale data. Local state catches the double tap; the DATABASE catches the
      // second phone, whose local state is exactly what is out of date. If the
      // check itself fails (offline) the save goes ahead rather than blocking.
      if(!editingId){
        let dupe=dieselReadings.find(r=>r.generatorId===selGen&&r.date===entryDate);
        if(!dupe){try{const{data}=await supabase.from("diesel_readings").select("id").eq("generator_id",selGen).eq("date",entryDate).limit(1);if(data&&data.length)dupe=data[0];}catch(e){}}
        if(dupe){setMsg(`Already saved: ${g?.name||"this asset"} already has a reading for ${entryDate}, so nothing new was added. To change it, pick ${g?.name||"it"} again from the list and the saved reading opens for editing.`);setSaving(false);return;}
      }
      // Opening ALWAYS comes from the previous day's closing (live), never a
      // stale stored value; manual entry only for the first-ever reading.
      const opn=openingOf(selGen);
      const hOpen=opn.value!=null?opn.value:(parseFloat(hoursOpening)||null);
      const hClose=parseFloat(hoursClosing)||null;
      // A meter can't run backwards: closing below opening is a typo (Akure 4
      // typed 500 after a 520 opening → -300 L "consumption" in the data).
      if(hOpen!=null&&hClose!=null&&hClose<hOpen){
        setMsg(`Error: Closing hours (${hClose.toLocaleString()}) cannot be below opening hours (${hOpen.toLocaleString()}) — the meter can't run backwards. Check the reading.${meterAdvice(g?.name||"the generator")}`);
        setSaving(false);return;
      }
      // ...nor jump further than it could possibly run. 48 h per day of gap, not
      // 24: readings on consecutive dates can be ~2 days apart in clock time
      // (4 genuine app readings logged 25-34 h). The usual cause is a dropped
      // decimal point -- Ado 1 typed 352922 for 3529.22 on 30 Sep 2026, which
      // booked 3,420,564 L for one day. Of 2,708 app readings since June, this
      // rule blocks only that one.
      if(hOpen!=null&&hClose!=null){
        const gapDays=openGap(opn);
        const maxRun=48*gapDays;
        if((hClose-hOpen)*sc>maxRun){
          const fix=suggestDecimal(hOpen,hClose,maxRun/sc);
          setMsg(`Error: Closing hours (${hClose.toLocaleString()}) are ${Math.round((hClose-hOpen)*sc).toLocaleString()} hours after opening (${hOpen.toLocaleString()}). A generator cannot run that long in ${gapDays} day${gapDays>1?"s":""}.${fix!=null?` Did you mean ${fix}? It looks like a missing decimal point.`:" Check the reading."}${meterAdvice(g?.name||"the generator")}`);
          setSaving(false);return;
        }
      }
      const hrsRun=(hOpen!=null&&hClose!=null)?hClose-hOpen:null;
      const actualLevel=parseFloat(dieselLevel)||null;
      // Diesel added = admin distributions to this store on this date that the
      // store has ACCEPTED (received_confirmed). Acceptance is the trigger; an
      // unaccepted delivery is not counted (not a manually-typed figure either).
      // At an oven+generator store, deliveries go into the MAIN (generator)
      // tank — counting them on the oven reading too double-counts (Ondo
      // Bakery Jul 4: 2,000 L landed on both). Ovens only count deliveries at
      // oven-only stores (no generator asset).
      const storeForAdd=g?.loc||userStore||"";
      const storeHasGenAsset=(generators||[]).some(x=>x.loc===storeForAdd&&x.assetType!=="oven");
      const myTank=tankOfGen(selGen);
      const addedDay=((g?.assetType==="oven"&&storeHasGenAsset)?0:(dieselDistributions||[]).filter(d=>d.storeLoc===storeForAdd&&d.date===entryDate&&d.confirmed).reduce((s,d)=>s+(d.litres||0),0))
        +(dieselTransfers||[]).filter(t=>isIncoming(t,storeForAdd)&&t.date===entryDate&&t.confirmed&&tankK(transferTankOf(t,generators),storeForAdd)===myTank).reduce((s,t)=>s+(t.litres||0),0);   // accepted diesel from another store, on the tank it went into
      // A delivery counts ONCE per tank: when the store's other generator was
      // already logged today, what its reading counted is not counted again
      // (Ikare CR 16 Jul 2026: one 2,000 L delivery landed on both generators).
      const dayRows=sameDayTank(selGen);
      const added=Math.max(0,addedDay-dayRows.reduce((s,r)=>s+(r.dieselAdded||0),0));
      const isOven=g?.assetType==="oven";
      // Hours of grid power: from the on/off log when the store used it that day.
      const pwSave=powerReady?powerOnDay(powerPeriods,g?.loc||userStore||"",entryDate):{count:0};
      const nHours=pwSave.count>0?pwSave.hours:(parseFloat(nepaHours)||0);
      const bl=genBaselines?.find(b=>b.generator_id===selGen);
      const baselineRate=bl?.avg_litres_per_hour||null;
      const thresholdPct=bl?.threshold_pct||20;
      const fallbackRate=g?.tank?g.tank/10:15;
      const rate=baselineRate||fallbackRate;
      const theoretical=(hrsRun&&!kh)?hrsRun*rate:null;
      // Same-day transfers OUT of this tank (to vehicles/oven) are not consumption:
      // from any of the store's generators, or saved with no source (it still
      // came out of the store's tank). An oven also counts what was moved INTO it.
      const transfersOut=(dieselTransfers||[]).filter(t=>t.date===entryDate&&tankK(t.sourceGenId,t.storeLoc)===myTank).reduce((s,t)=>s+(t.litres||0),0);
      const tInOven=isOven?(dieselTransfers||[]).filter(t=>t.date===entryDate&&t.destType==="oven"&&t.destId===selGen).reduce((s,t)=>s+(t.litres||0),0):0;
      const prevRd=getPrevTankReading(selGen);
      const prevLevel=prevRd?.dieselLevelActual!=null?prevRd.dieselLevelActual:null;
      // Consumption & rate:
      //  - OVEN (no hour meter): consumption = the measured tank drop
      //    (prev level + added + moved in - transfers out - current level); its rate is
      //    L/BATCH, not L/hr. Computing hours×rate here (as for a generator)
      //    left oven consumption NULL and stored a bogus 15 L/hr rate.
      //  - GENERATOR: modelled as hours × baseline rate (theoretical).
      const batchesNum=(batches!==""&&batches!=null)?parseFloat(batches):null;
      let consumptionLitres,consumptionRate;
      if(isOven){
        consumptionLitres=(actualLevel!=null&&prevLevel!=null)?Math.max(0,Math.round(prevLevel+added+tInOven-transfersOut-actualLevel)):null;
        const unitsNum=(batchesNum||0)+((pansReady&&pans!=="")?(parseFloat(pans)||0):0);
        consumptionRate=(consumptionLitres!=null&&unitsNum>0)?Math.round(consumptionLitres/unitsNum*100)/100:null;
      }else if(kh){
        // 10-hour-step meter: no daily model -- store what left the tank (checked by month, khMonths)
        consumptionLitres=(actualLevel!=null&&prevLevel!=null)?Math.max(0,Math.round(prevLevel+added-transfersOut-actualLevel)):null;
        consumptionRate=null;
      }else{
        consumptionLitres=theoretical!=null?Math.round(theoretical):null;
        consumptionRate=rate;
      }
      // Discrepancy flag — generators only (ovens track L/batch, not a
      // level-vs-hours model, so they are not flagged here).
      // Two of the store's generators logged on one day (one tank): judge the DAY
      // -- the tank before the day + everything received - everything moved out
      // - both generators' expected burn -- and share the gap between the
      // readings by expected burn; a flagged day is flagged ONCE, on the
      // generator that should have burned most. The earlier reading's gap is
      // rewritten after the save (otherGaps). With one reading: the usual check.
      const rateOf=(gid)=>{const b=genBaselines?.find(x=>x.generator_id===gid)?.avg_litres_per_hour;if(b)return b;const gg=generators.find(x=>x.id===gid);return gg?.tank?gg.tank/10:15;};
      const dayTheo=(theoretical||0)+dayRows.reduce((s,r)=>s+(r.hoursRun>0?r.hoursRun*rateOf(r.generatorId):0),0);
      const otherGaps=[];
      let discrepancy=null;let discFlag=false;
      if(!isOven&&!kh&&actualLevel!=null&&prevLevel!=null&&(dayRows.length?dayTheo>0:theoretical!=null)){
        const expectedLevel=prevLevel+addedDay-transfersOut-dayTheo;   // one reading: addedDay = added, dayTheo = theoretical
        const dayGap=actualLevel-expectedLevel;
        const pctDiff=dayTheo>0?Math.abs(dayGap)/dayTheo*100:0;
        // Min-GAP floor (must match backfill_discrepancy_flags.py): only flag
        // when the discrepancy itself exceeds ~25 L — below dipstick resolution
        // a gap is measurement noise. Keying the floor off the gap (not the
        // expected burn) fixes the case where a short run with a LARGE actual
        // drop was wrongly suppressed while a smaller gap flagged.
        const dayFlag=pctDiff>thresholdPct&&Math.abs(dayGap)>=25;
        if(dayRows.length){
          const parts=[{id:null,th:theoretical||0},...dayRows.map(r=>({id:r.id,th:r.hoursRun>0?r.hoursRun*rateOf(r.generatorId):0}))];
          const lead=parts.reduce((a,x)=>x.th>a.th?x:a,parts[0]);
          parts.forEach(x=>{const d=x.th>0?Math.round(dayGap*x.th/dayTheo):null;const f=x===lead&&dayFlag;
            if(x.id==null){discrepancy=d;discFlag=f;}else otherGaps.push({id:x.id,discrepancy_litres:d,discrepancy_flag:f});});
        }else{discrepancy=dayGap;discFlag=dayFlag;}
      }
      // Tank-level sanity check (2026-10-01 sweep). Three typed-in level typos --
      // Akure 6 entered 20 for ~2,200 L -- each made a fake loss AND a fake gain,
      // and deliveries landing on the wrong day made 1,000-2,500 L phantom flags.
      // ASK, never block: a real loss must still be recordable. Thresholds measured
      // on 2,647 app readings: fires on ~1.3% (about 1 in 75) and catches all three
      // typos. Rise: over 100 L that no accepted delivery or logged transfer in
      // explains (skipped when a delivery is waiting to be accepted -- the existing
      // prompt covers that). Drop: beyond the expected burn by more than the larger
      // of 150 L or twice that burn. Generators only for drops (ovens have no meter).
      if(actualLevel!=null&&prevLevel!=null){
        const tIn=tInOven;
        const rise=actualLevel-prevLevel-addedDay-tIn;
        const drop=prevLevel+addedDay-transfersOut-actualLevel;
        // most a 10-hour-step meter's hours could burn: one step more than it shows, at its usual rate
        const khMax=kh?((hrsRun||0)*sc+KH_STEP_H)*(((khMonths(dieselReadings,g,entryDate)[0]||{}).usual)||rate):0;
        const pendingToday=(dieselDistributions||[]).some(d=>d.storeLoc===storeForAdd&&d.date===entryDate&&!d.confirmed)||(dieselTransfers||[]).some(t=>isIncoming(t,storeForAdd)&&t.date===entryDate&&!t.confirmed);
        const fromTo=`${prevLevel.toLocaleString()} L on ${prevRd?.date||"the last reading"} to ${actualLevel.toLocaleString()} L`;
        let q=null;
        if(rise>100&&!pendingToday){
          q=`The tank level went UP by ${Math.round(rise).toLocaleString()} L (from ${fromTo}), but no delivery has been accepted${isOven?" and no transfer into this oven is logged":""} for ${entryDate}.\n\n- If diesel arrived, accept the delivery${isOven?" or log the transfer":""} first, then save.\n- If the level is a typo, press Cancel and correct it.\n\nPress OK only if ${actualLevel.toLocaleString()} L is right.`;
        }else if(kh&&drop>khMax+Math.max(150,khMax)){
          q=`The tank level went DOWN by ${Math.round(drop).toLocaleString()} L (from ${fromTo}), but ${g?.name||"the generator"}'s hour meter ${(hrsRun||0)>0?`moved only about ${Math.round(hrsRun*sc).toLocaleString()} hours`:"hasn't moved"} since the last reading. It moves in 10-hour steps, so the generator ran at most about ${Math.round((hrsRun||0)*sc+KH_STEP_H).toLocaleString()} hours, which burns at most about ${Math.round(khMax).toLocaleString()} L${transfersOut>0?` (and ${Math.round(transfersOut).toLocaleString()} L was transferred out)`:""}.\n\n- If the level is a typo, press Cancel and correct it.\n- If it is right, press OK. It will count in this month's check.\n\nIs ${actualLevel.toLocaleString()} L correct?`;
        }else if(!isOven&&!kh&&(theoretical!=null||dayTheo>0)&&drop>dayTheo+Math.max(150,2*dayTheo)){
          q=`The tank level went DOWN by ${Math.round(drop).toLocaleString()} L (from ${fromTo}), but the generator only ran long enough to burn about ${Math.round(dayTheo).toLocaleString()} L${transfersOut>0?` (and ${Math.round(transfersOut).toLocaleString()} L was transferred out)`:""}.\n\n- If the level is a typo, press Cancel and correct it.\n- If it is right, press OK. The reading will be flagged for review.\n\nIs ${actualLevel.toLocaleString()} L correct?`;
        }
        if(q&&!confirm(q)){setSaving(false);return;}
      }
      // Helper for photo upload
      const existing=editingId?dieselReadings.find(r=>r.id===editingId):null;
      const upGen=await uploadMeterPhoto(photo,"diesel-readings",selGen);
      const upNepa=await uploadMeterPhoto(nepaPhoto,"nepa-readings",selGen);
      const upTank=await uploadMeterPhoto(tankPhoto,"diesel-tank",selGen);
      const upFailed=[["generator meter photo",upGen],["NEPA meter photo",upNepa],["tank photo",upTank]].filter(x=>x[1].error);
      if(upFailed.length){
        const why=upFailed.map(x=>x[0]+" - "+x[1].error).join("; ");
        setMsg("Photo upload failed: "+why);
        if(!confirmWithoutPhoto(upFailed.length>1?"photos":upFailed[0][0],why)){setSaving(false);return;}
      }
      const genPhotoUrl=photo?upGen.url:(existing?.genPhotoUrl||"");
      const nepaPhotoUrl=nepaPhoto?upNepa.url:(existing?.nepaPhotoUrl||"");
      const tankPhotoUrl=tankPhoto?upTank.url:(existing?.dieselLevelPhotoUrl||"");
      // Build record
      const record=fromDR({
        generatorId:selGen,storeLoc:g?.loc||userStore||"",date:entryDate,
        genHoursOpening:hOpen,genHoursClosing:hClose,
        dieselLevelActual:actualLevel,dieselLevelTheoretical:theoretical?Math.round(theoretical):null,
        dieselAdded:added,consumptionLitres:consumptionLitres,consumptionRate:consumptionRate,
        genPhotoUrl:genPhotoUrl,genSource:inputMode,
        dieselLevelPhotoUrl:tankPhotoUrl,
        aiReadings:aiNotes?{raw:aiNotes}:null,aiConfidence:null,
        nepaHours:nHours,nepaMeterOpening:parseFloat(nepaMeterOpen)||null,
        nepaMeterClosing:parseFloat(nepaMeterClose)||null,nepaPhotoUrl:nepaPhotoUrl,nepaSource:nepaMode,
        discrepancyLitres:discrepancy!=null?Math.round(discrepancy):null,discrepancyFlag:discFlag,
        batchesProduced:batches!==""?parseFloat(batches):null,
        ...(pansReady?{pansFired:pans!==""?parseFloat(pans):null}:{}),
        submittedBy:user?.uid||null,notes:notes
      });
      let saved;
      if(editingId){
        saved=await db.updateDieselReading(editingId,record);
        if(saved){setDieselReadings(prev=>prev.map(r=>r.id===editingId?toDR(saved):r));}
      }else{
        saved=await db.addDieselReading(record);
        if(saved){setDieselReadings(prev=>[toDR(saved),...prev]);}
      }
      // the store's other generator logged today: its share of the day's gap
      if(saved)for(const u of otherGaps){try{const{id,...body}=u;const row=await db.updateDieselReading(id,body);if(row)setDieselReadings(prev=>prev.map(r=>r.id===id?toDR(row):r));}catch(e){console.error("Same-day gap update:",e);}}
      // Update generator hours (only when entering today's reading, to avoid backwards-overwriting)
      if(hClose&&!isBackdated){
        await db.updateGenerator(selGen,{hrs:hClose});
        setGenerators(prev=>prev.map(gg=>gg.id===selGen?{...gg,hrs:hClose}:gg));
      }
      // Also save to odo_log for compatibility (only for new entries, not edits)
      if(hClose&&!editingId){
        const odoEntry={asset:selGen,reading:hClose,date:entryDate,type:inputMode==="photo"?"photo":"manual"};
        const savedOdo=await db.addOdoLog(odoEntry);
        if(savedOdo)setOdoLog(prev=>[...prev,toOdo(savedOdo)]);
      }
      // Auto-learn baseline from this reading
      // Managers only: a running mean of per-day rates drifts the pooled baseline
      // that recalc_baselines.py maintains, and since 20261005 store staff cannot
      // write baselines at all (a raised baseline would hide losses).
      if(isAdmin&&!kh&&hrsRun&&hrsRun>0&&actualLevel!=null&&!dayRows.length){
        const prev=getPrevTankReading(selGen);
        if(prev?.dieselLevelActual!=null){
          const actualConsumption=prev.dieselLevelActual+added-transfersOut-actualLevel;
          if(actualConsumption>0){
            const actualRate=actualConsumption/hrsRun;
            const oldBl=genBaselines?.find(b=>b.generator_id===selGen);
            const oldCount=oldBl?.baseline_readings_count||0;
            const oldAvg=oldBl?.avg_litres_per_hour||actualRate;
            const newCount=oldCount+1;
            const newAvg=((oldAvg*oldCount)+actualRate)/newCount;
            const oldMin=oldBl?.min_rate!=null?Math.min(oldBl.min_rate,actualRate):actualRate;
            const oldMax=oldBl?.max_rate!=null?Math.max(oldBl.max_rate,actualRate):actualRate;
            try{
              const upserted=await db.upsertGeneratorBaseline({generator_id:selGen,avg_litres_per_hour:Math.round(newAvg*100)/100,baseline_readings_count:newCount,last_calculated:new Date().toISOString(),min_rate:Math.round(oldMin*100)/100,max_rate:Math.round(oldMax*100)/100,threshold_pct:oldBl?.threshold_pct||20});
              if(upserted)setGenBaselines(prev=>{const filtered=prev.filter(b=>b.generator_id!==selGen);return[...filtered,upserted];});
            }catch(e){console.error("Baseline update error:",e);}
          }
        }
      }
      if(discFlag){
        setMsg("Saved! WARNING: Diesel level discrepancy of "+Math.abs(Math.round(discrepancy))+"L detected. Expected ~"+Math.round(theoretical)+"L consumption but actual levels differ.");
      }else{
        setMsg("Reading saved successfully!");
      }
      setStep("done");
    }catch(e){setMsg("Error: "+e.message);}
    setSaving(false);
  };

  // ---- One tank, two or more generators: the level once, a meter each ----
  const setTR=(id,patch)=>setTankRows(prev=>({...prev,[id]:{...(prev[id]||{}),...patch}}));
  const handleTankGenPhoto=(id,e)=>{const file=e.target.files?.[0];if(!file)return;const reader=new FileReader();reader.onload=ev=>setTR(id,{photo:file,preview:ev.target.result});reader.readAsDataURL(file);};
  const tankRateOf=(gid)=>{const b=genBaselines?.find(x=>x.generator_id===gid)?.avg_litres_per_hour;if(b)return b;const gg=generators.find(x=>x.id===gid);return gg?.tank?gg.tank/10:15;};
  const numOrNull=v=>(v!==""&&v!=null&&!isNaN(parseFloat(v)))?parseFloat(v):null;
  // one generator's part of the tank entry: what was saved that day, its meter,
  // and whether it is written (saved earlier and past the edit window = kept as is)
  const tankRow=(g)=>{const ex=existingForGenDate(g.id)||null;const t=tankRows[g.id]||{};const opn=openingOf(g.id);const own=opn.prev;
    const meter=opn.value!=null;   // its meter is on record: closing (or "didn't run") required
    const open=meter?opn.value:numOrNull(t.open);
    const close=t.off?open:numOrNull(t.close);
    const hrs=(open!=null&&close!=null)?close-open:null;
    return{g,ex,t,own,opn,meter,open,close,hrs,write:!ex||checkEditWindow(ex).canEdit};};
  // The tank's day: the level before the day + accepted deliveries / transfers in
  // - transfers out - the level now = what the generators used, against what
  // their hours explain (hours x each one's usual rate). The same check as one
  // generator's reading (20% AND >= 25 L), judged once for the day.
  const tankCalc=(rows,level)=>{
    const g0=rows[0].g;const store=g0.loc||userStore||"";const key=tankOfGen(g0.id);
    const prev=getPrevTankReading(g0.id);const prevLevel=prev?.dieselLevelActual!=null?prev.dieselLevelActual:null;
    const added=(dieselDistributions||[]).filter(d=>d.storeLoc===store&&d.date===entryDate&&d.confirmed).reduce((s,d)=>s+(d.litres||0),0)
      +(dieselTransfers||[]).filter(t=>isIncoming(t,store)&&t.date===entryDate&&t.confirmed&&tankK(transferTankOf(t,generators),store)===key).reduce((s,t)=>s+(t.litres||0),0);
    const out=(dieselTransfers||[]).filter(t=>t.date===entryDate&&tankK(t.sourceGenId,t.storeLoc)===key).reduce((s,t)=>s+(t.litres||0),0);
    rows.forEach(x=>{const h=x.write?x.hrs:(x.ex.hoursRun||0);x.h=h;x.rate=tankRateOf(x.g.id);x.th=h>0?h*x.rate:0;});
    const theo=rows.reduce((s,x)=>s+x.th,0);
    let gap=null,flag=false;
    if(level!=null&&prevLevel!=null&&theo>0){gap=level-(prevLevel+added-out-theo);flag=Math.abs(gap)/theo*100>20&&Math.abs(gap)>=25;}
    return{store,key,prev,prevLevel,added,out,theo,gap,flag,used:(level!=null&&prevLevel!=null)?prevLevel+added-out-level:null};};
  const openTank=(store,gens)=>{
    const init={};const exs=[];
    gens.forEach(g=>{const ex=existingForGenDate(g.id);if(ex)exs.push(ex);const meter=openingOf(g.id).value!=null;
      const off=!!(ex&&ex.genHoursClosing!=null&&ex.genHoursOpening!=null&&ex.genHoursClosing===ex.genHoursOpening);
      init[g.id]={open:(!meter&&ex?.genHoursOpening!=null)?String(ex.genHoursOpening):"",close:(ex?.genHoursClosing!=null&&!off)?String(ex.genHoursClosing):"",off,photo:null,preview:ex?.genPhotoUrl||""};});
    const lv=exs.find(r=>r.dieselLevelActual!=null);const nh=exs.find(r=>r.nepaHours);
    setEditingId(null);setSelGen("");setTankGens(gens.map(g=>g.id));setTankStore(store);setTankRows(init);
    setDieselLevel(lv?String(lv.dieselLevelActual):"");setTankPhoto(null);setTankPreview((exs.find(r=>r.dieselLevelPhotoUrl)||{}).dieselLevelPhotoUrl||"");
    setNotes((exs.find(r=>r.notes)||{}).notes||"");setNepaHours(nh?String(nh.nepaHours):"");
    setTankEdit(exs.length===gens.length);setMsg("");setStep("tank");};   // all saved already = an edit
  const handleSaveTank=async()=>{
    const gens=tankGens.map(id=>generators.find(x=>x.id===id)).filter(Boolean);if(gens.length<2)return;
    if(lockInfo.locked){setMsg("Cannot save: "+lockInfo.reason);return;}
    const rows=gens.map(tankRow);const writes=rows.filter(x=>x.write);const fixed=rows.filter(x=>!x.write);
    if(!writes.length){setMsg("Nothing to save: these readings can no longer be changed here. Contact a Fleet Manager or Super Admin.");return;}
    const lockedLv=fixed.find(x=>x.ex.dieselLevelActual!=null);
    if(!lockedLv&&numOrNull(dieselLevel)==null){setMsg("Type the tank level (litres).");return;}
    const level=lockedLv?lockedLv.ex.dieselLevelActual:(parseFloat(dieselLevel)||null);
    for(const x of writes){
      const nm=x.g.name;
      if(x.meter&&x.close==null){setMsg(`Type ${nm}'s closing hours, or tick "Didn't run today".`);return;}
      if(!x.meter&&x.close!=null&&x.open==null){setMsg(`${nm} has no hour meter reading on record yet - type its opening hours too (or leave both empty if it has no working hour meter).`);return;}
      if(x.open!=null&&x.close!=null&&x.close<x.open){setMsg(`Error: ${nm}'s closing hours (${x.close.toLocaleString()}) cannot be below its opening hours (${x.open.toLocaleString()}) - the meter can't run backwards. Check the reading.${meterAdvice(nm)}`);return;}
      if(x.open!=null&&x.close!=null){
        const gd=openGap(x.opn);const mx=48*gd;
        if(x.close-x.open>mx){const fix=suggestDecimal(x.open,x.close,mx);
          setMsg(`Error: ${nm}'s closing hours (${x.close.toLocaleString()}) are ${Math.round(x.close-x.open).toLocaleString()} hours after opening (${x.open.toLocaleString()}). A generator cannot run that long in ${gd} day${gd>1?"s":""}.${fix!=null?` Did you mean ${fix}? It looks like a missing decimal point.`:" Check the reading."}${meterAdvice(nm)}`);return;}
      }
    }
    const newRows=writes.filter(x=>!x.ex);
    if(isBackdated&&requirePhotoBackdated&&newRows.length){
      const need=newRows.filter(x=>x.hrs>0&&!x.t.photo);
      if(need.length){setMsg(`A photo of ${need.map(x=>x.g.name).join(" and ")}'s hour meter is required for a backdated entry.`);return;}
      if(!newRows.some(x=>x.t.photo)&&!tankPhoto){setMsg("A photo is required for a backdated entry - take the tank photo.");return;}
    }
    const c=tankCalc(rows,level);
    // Questions -- OK saves anyway (the same ones a single generator's reading asks)
    const pend=(dieselDistributions||[]).filter(d=>d.storeLoc===c.store&&d.date===entryDate&&!d.confirmed);
    if(pend.length){const pl=pend.reduce((s,d)=>s+(d.litres||0),0);
      if(!confirm(`${pl.toLocaleString()} L was delivered to your store on ${entryDate} but has not been accepted yet, so it will NOT be added to this reading. Tap the green Accept button to include it.\n\nSave the reading without it anyway?`))return;}
    if(newRows.length){
      const gPrev=c.prev;
      if(gPrev&&!rows.some(x=>x.ex)){
        const gapDays=Math.round((new Date(entryDate)-new Date(gPrev.date))/86400000);
        if(gapDays>1){
          const gapL=(dieselDistributions||[]).filter(d=>d.storeLoc===c.store&&d.date>gPrev.date&&d.date<entryDate).reduce((s,d)=>s+(d.litres||0),0);
          let m=`The last reading for this tank was ${gPrev.date} - you are skipping ${gapDays-1} day(s). This entry will lump ${gapDays} days of usage into one reading.`;
          m+=gapL>0?`\n\nIMPORTANT: ${gapL.toLocaleString()} L was delivered on the skipped day(s) and will NOT be counted anywhere. Log the missed day(s) first (change the Reading Date at the top) and accept the delivery there.`:`\n\nBetter: log the missed day(s) first using the Reading Date picker.`;
          if(!confirm(m+`\n\nSave this reading anyway?`))return;
        }
      }
      // a generator not logged for a day while the tank was: its hours since then all land today
      for(const x of newRows){const own=x.own;if(!own||!gPrev||own.genHoursClosing==null||x.close==null||x.opn.change)continue;
        const ownGap=Math.round((new Date(entryDate)-new Date(own.date))/86400000);const ranH=x.close-own.genHoursClosing;
        if(ownGap>1&&gPrev.date>own.date&&ranH>0){
          const sk=ownGap-1,days=sk>1?`the ${sk} skipped days`:"the skipped day";const h=(Math.round(ranH*100)/100).toLocaleString();
          if(!confirm(`${x.g.name} was last logged on ${own.date} (${sk} day${sk>1?"s":""} skipped), but the tank was read since then. Its hour meter has moved ${h} h since ${own.date}.\n\nIf ${x.g.name} ran on ${days}, all ${h} h will count on ${entryDate}, while the diesel it burned was already taken off the tank on ${days} - today will look like it used too little, and ${sk>1?"those days":"that day"} too much.\n\nBetter: add ${x.g.name} to ${days} first (change the Reading Date at the top and open the tank). If ${x.g.name} did not run on ${days}, save anyway.\n\nSave this reading anyway?`))return;
        }
      }
    }
    if(level!=null&&c.prevLevel!=null){
      const rise=level-c.prevLevel-c.added;const drop=c.prevLevel+c.added-c.out-level;
      const pendingToday=pend.length>0||(dieselTransfers||[]).some(t=>isIncoming(t,c.store)&&t.date===entryDate&&!t.confirmed);
      const fromTo=`${c.prevLevel.toLocaleString()} L on ${c.prev?.date||"the last reading"} to ${level.toLocaleString()} L`;
      const noMeter=writes.filter(x=>x.close==null).map(x=>x.g.name);
      let q=null;
      if(rise>100&&!pendingToday){
        q=`The tank level went UP by ${Math.round(rise).toLocaleString()} L (from ${fromTo}), but no delivery has been accepted for ${entryDate}.\n\n- If diesel arrived, accept the delivery first, then save.\n- If the level is a typo, press Cancel and correct it.\n\nPress OK only if ${level.toLocaleString()} L is right.`;
      }else if(drop>c.theo+Math.max(150,2*c.theo)){
        q=`The tank level went DOWN by ${Math.round(drop).toLocaleString()} L (from ${fromTo}), but ${c.theo>0?`the generators' hours only explain about ${Math.round(c.theo).toLocaleString()} L`:"the hour meters show no running"}${noMeter.length?` (${noMeter.join(", ")}: no hour meter reading)`:""}${c.out>0?` (and ${Math.round(c.out).toLocaleString()} L was transferred out)`:""}.\n\n- If the level is a typo, press Cancel and correct it.\n- If it is right, press OK.${c.theo>0?" The reading will be flagged for review.":""}\n\nIs ${level.toLocaleString()} L correct?`;
      }
      if(q&&!confirm(q))return;
    }
    setSaving(true);setMsg("");
    try{
      // a second phone may have saved one of them since this page loaded
      for(const x of newRows){let dup=null;try{const{data}=await supabase.from("diesel_readings").select("id").eq("generator_id",x.g.id).eq("date",entryDate).limit(1);if(data&&data.length)dup=data[0];}catch(e){}
        if(dup){setMsg(`Already saved: ${x.g.name} already has a reading for ${entryDate} (from another phone). Refresh the page, then open the tank again.`);setSaving(false);return;}}
      const upTank=await uploadMeterPhoto(tankPhoto,"diesel-tank",c.store);
      const ups={};for(const x of writes)ups[x.g.id]=await uploadMeterPhoto(x.t.photo||null,"diesel-readings",x.g.id);
      const failed=[...(upTank.error?[["tank photo",upTank]]:[]),...writes.filter(x=>ups[x.g.id].error).map(x=>[x.g.name+" meter photo",ups[x.g.id]])];
      if(failed.length){const why=failed.map(f=>f[0]+" - "+f[1].error).join("; ");setMsg("Photo upload failed: "+why);
        if(!confirmWithoutPhoto(failed.length>1?"photos":failed[0][0],why)){setSaving(false);return;}}
      const pwSave=powerReady?powerOnDay(powerPeriods,c.store,entryDate):{count:0};
      const nHours=pwSave.count>0?pwSave.hours:(parseFloat(nepaHours)||0);
      // the day's gap shared by expected burn, flagged ONCE (on the generator that should have burned most)
      const lead=rows.reduce((a,x)=>x.th>a.th?x:a,rows[0]);
      rows.forEach(x=>{x.disc=(c.gap!=null&&x.th>0)?Math.round(c.gap*x.th/c.theo):null;x.flag=!!(c.flag&&x===lead);});
      // the day's deliveries count ONCE for the tank: all on one written reading
      const toAdd=Math.max(0,c.added-fixed.reduce((s,x)=>s+(x.ex.dieselAdded||0),0));
      const addOn=writes.reduce((a,x)=>x.th>a.th?x:a,writes[0]);
      for(const x of writes){
        const rec=fromDR({
          generatorId:x.g.id,storeLoc:c.store,date:entryDate,
          genHoursOpening:x.open,genHoursClosing:x.close,
          dieselLevelActual:level,dieselLevelTheoretical:x.th>0?Math.round(x.th):null,
          dieselAdded:x===addOn?toAdd:0,consumptionLitres:x.th>0?Math.round(x.th):null,consumptionRate:x.rate,
          genPhotoUrl:x.t.photo?ups[x.g.id].url:(x.ex?.genPhotoUrl||""),genSource:x.t.photo?"photo":(x.ex?.genSource||"manual"),
          dieselLevelPhotoUrl:tankPhoto?upTank.url:(x.ex?.dieselLevelPhotoUrl||tankPreview||""),
          aiReadings:x.ex?.aiReadings||null,aiConfidence:x.ex?.aiConfidence||null,
          nepaHours:nHours,nepaMeterOpening:x.ex?.nepaMeterOpening??null,nepaMeterClosing:x.ex?.nepaMeterClosing??null,
          nepaPhotoUrl:x.ex?.nepaPhotoUrl||"",nepaSource:x.ex?.nepaSource||"manual",
          discrepancyLitres:x.disc,discrepancyFlag:x.flag,batchesProduced:null,
          ...(pansReady?{pansFired:null}:{}),
          submittedBy:x.ex?.submittedBy||user?.uid||null,notes:notes
        });
        let saved;
        if(x.ex){saved=await db.updateDieselReading(x.ex.id,rec);if(saved)setDieselReadings(prev=>prev.map(r=>r.id===x.ex.id?toDR(saved):r));}
        else{saved=await db.addDieselReading(rec);if(saved)setDieselReadings(prev=>[toDR(saved),...prev]);}
        if(!saved)throw new Error(`${x.g.name}'s reading was not saved - check your connection and press Submit again.`);
        if(x.close!=null&&!isBackdated&&x.close!==x.g.hrs){await db.updateGenerator(x.g.id,{hrs:x.close});setGenerators(prev=>prev.map(gg=>gg.id===x.g.id?{...gg,hrs:x.close}:gg));}
        if(x.close!=null&&!x.ex){const savedOdo=await db.addOdoLog({asset:x.g.id,reading:x.close,date:entryDate,type:x.t.photo?"photo":"manual"});if(savedOdo)setOdoLog(prev=>[...prev,toOdo(savedOdo)]);}
      }
      // a reading kept as it is still gets its share of the day's gap
      for(const x of fixed){if(x.disc!==x.ex.discrepancyLitres||x.flag!==!!x.ex.discrepancyFlag){try{const row=await db.updateDieselReading(x.ex.id,{discrepancy_litres:x.disc,discrepancy_flag:x.flag});if(row)setDieselReadings(prev=>prev.map(r=>r.id===x.ex.id?toDR(row):r));}catch(e){console.error("Same-day gap update:",e);}}}
      setMsg(c.flag
        ?`Saved! WARNING: Diesel level discrepancy of ${Math.abs(Math.round(c.gap))}L detected. ${Math.round(c.used).toLocaleString()} L left the tank${c.out>0?" (after transfers)":""}, but the generators' hours explain about ${Math.round(c.theo).toLocaleString()} L.`
        :`Reading saved for ${writes.map(x=>x.g.name).join(" and ")}.`);
      setStep("done");
    }catch(e){setMsg("Error: "+e.message);}
    setSaving(false);
  };

  const resetForm=()=>{
    setStep("select");setSelGen("");setEditingId(null);setEntryDate(todayStr);
    setInputMode("photo");setPhoto(null);setPreview("");
    setAnalyzing(false);setMsg("");setAiNotes("");setHoursOpening("");setHoursClosing("");
    setDieselLevel("");setDieselAdded("");setTankPhoto(null);setTankPreview("");setBatches("");setPans("");
    setNepaMode("manual");setNepaHours("");
    setNepaPhoto(null);setNepaPreview("");setNepaMeterOpen("");setNepaMeterClose("");setNotes("");
    setTankGens([]);setTankStore("");setTankRows({});setTankEdit(false);
  };

  // Load existing reading into form for edit
  const loadForEdit=(r)=>{
    setEditingId(r.id);setSelGen(r.generatorId);setEntryDate(r.date);
    setHoursOpening(r.genHoursOpening?String(r.genHoursOpening):"");
    setHoursClosing(r.genHoursClosing?String(r.genHoursClosing):"");
    setDieselLevel(r.dieselLevelActual!=null?String(r.dieselLevelActual):"");
    setDieselAdded(r.dieselAdded?String(r.dieselAdded):"");
    setNepaHours(r.nepaHours?String(r.nepaHours):"");
    setNepaMeterOpen(r.nepaMeterOpening?String(r.nepaMeterOpening):"");
    setNepaMeterClose(r.nepaMeterClosing?String(r.nepaMeterClosing):"");
    setBatches(r.batchesProduced!=null?String(r.batchesProduced):"");setPans(r.pansFired!=null?String(r.pansFired):"");
    setNotes(r.notes||"");setInputMode(r.genSource||"manual");setNepaMode(r.nepaSource||"manual");
    setPreview(r.genPhotoUrl||"");setNepaPreview(r.nepaPhotoUrl||"");setTankPreview(r.dieselLevelPhotoUrl||"");
    setStep("input");
  };

  // Store ranking (anonymous)
  const getStoreRank=()=>{
    if(!userStore)return null;
    const last30=dieselReadings.filter(r=>{const d=new Date(r.date);const ago=new Date();ago.setDate(ago.getDate()-30);return d>=ago;});
    const storeData={};
    last30.forEach(r=>{
      if(!storeData[r.storeLoc])storeData[r.storeLoc]={totalHrs:0,totalConsumption:0,count:0};
      storeData[r.storeLoc].totalHrs+=r.hoursRun||0;
      storeData[r.storeLoc].totalConsumption+=r.usedL||0;
      storeData[r.storeLoc].count++;
    });
    const ranked=Object.entries(storeData).filter(([,d])=>d.totalHrs>0).map(([loc,d])=>({loc,efficiency:d.totalConsumption/d.totalHrs})).sort((a,b)=>a.efficiency-b.efficiency);
    const myRank=ranked.findIndex(r=>r.loc===userStore)+1;
    return{rank:myRank,total:ranked.length,efficiency:ranked.find(r=>r.loc===userStore)?.efficiency};
  };

  const rank=isStoreStaff?getStoreRank():null;
  const selectedGen=generators.find(g=>g.id===selGen);
  const prevReading=selGen?getPrevReading(selGen):null;
  // Effective opening hours: previous day's closing if it exists (locked, live), else manual.
  const selOpen=selGen?openingOf(selGen):{value:null};
  const effOpen=selOpen.value!=null?selOpen.value:(parseFloat(hoursOpening)||null);
  // Diesel added = admin distributions to this store on the entry date that the
  // store has ACCEPTED. Acceptance is the trigger — a delivery only counts toward
  // the day's reading once accepted (received_confirmed).
  const storeForEntry=isStoreStaff?userStore:(selectedGen?.loc||tankStore||"");
  const dayDists=(dieselDistributions||[]).filter(d=>d.storeLoc===storeForEntry&&d.date===entryDate);
  // Deliveries count on the generator's reading; an oven at an oven+generator
  // store shows/stores 0 added (must mirror the same rule in handleSave).
  const entryStoreHasGen=(generators||[]).some(x=>x.loc===storeForEntry&&x.assetType!=="oven");
  const distsCountHere=!(selectedGen?.assetType==="oven"&&entryStoreHasGen);
  // diesel sent from another store to this one on the entry date (accepted = counts, like a delivery)
  const dayIncoming=storeTransfersReady?(dieselTransfers||[]).filter(t=>isIncoming(t,storeForEntry)&&t.date===entryDate):[];
  const pendingIncoming=dayIncoming.filter(t=>!t.confirmed);
  const tanksHere=activeTanks(storeForEntry,generators,dieselReadings);
  // already counted on the store's other generator's reading today (one tank)
  const sameDayOther=selGen?sameDayTank(selGen):[];
  const onOtherGen=sameDayOther.reduce((s,r)=>s+(r.dieselAdded||0),0);
  const autoAdded=Math.max(0,(distsCountHere?dayDists.filter(d=>d.confirmed).reduce((s,d)=>s+(d.litres||0),0):0)+dayIncoming.filter(t=>t.confirmed&&selectedGen&&tankK(transferTankOf(t,generators),storeForEntry)===tankOfGen(selectedGen.id)).reduce((s,t)=>s+(t.litres||0),0)-onOtherGen);
  const pendingDists=dayDists.filter(d=>!d.confirmed);
  // Diesel received on the entry date: deliveries + diesel sent from another store, each with Accept
  const renderReceived=(total,otherNote)=>(<div style={{marginTop:12,border:"1px solid #E8ECF1",borderRadius:10,overflow:"hidden"}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"10px 12px",background:"#F7F8FC"}}>
                <div style={{fontSize:12,fontWeight:700}}>Diesel Received Today</div>
                <div style={{fontSize:14,fontWeight:700,color:total>0?"#24A148":"#8D8D8D"}}>{total>0?total.toLocaleString()+" L":"0 L"}</div>
              </div>
              {otherNote}
              {dayIncoming.map(t=>(<div key={t.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8,padding:"9px 12px",borderTop:"1px solid #F0F2F5"}}>
                  <div style={{minWidth:0}}><div style={{fontSize:13,fontWeight:700,color:"#FF832B"}}>{t.litres.toLocaleString()} L</div><div style={{fontSize:10,color:"#8D8D8D"}}>From {t.storeLoc} (moved between stores){t.notes?" - "+t.notes:""}</div></div>
                  {t.confirmed?<span style={{display:"flex",alignItems:"center",gap:4,fontSize:11,fontWeight:700,color:"#24A148",whiteSpace:"nowrap"}}><Check size={13}/>Accepted{tanksHere.length>1?" - into "+(((generators||[]).find(x=>x.id===transferTankOf(t,generators))||{}).name||"the main tank"):""}</span>
                    :readOnly?<span style={{fontSize:11,fontWeight:600,color:"#B45309",whiteSpace:"nowrap"}}>Not accepted yet</span>:<AcceptTransferButton t={t} tanks={tanksHere} onAccept={async(tt,tank)=>{try{await acceptStoreTransfer(tt,user,setDieselTransfers,dieselReadings,setDieselReadings,generators,tank);}catch(e){alert("Error: "+e.message);}}}/>}
                </div>))}
              {dayDists.length===0&&dayIncoming.length===0
                ?<div style={{padding:"10px 12px",fontSize:11,color:"#8D8D8D",borderTop:"1px solid #E8ECF1"}}>No admin delivery recorded for this date. Diesel you receive from admin is added here automatically once you accept it.</div>
                :dayDists.map(d=>{const p=paidFromP(d,dieselPurchases,dieselDistributions,dieselStock);return(
                  <div key={d.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8,padding:"9px 12px",borderTop:"1px solid #F0F2F5"}}>
                    <div style={{minWidth:0}}>
                      <div style={{fontSize:13,fontWeight:700,color:P}}>{d.litres.toLocaleString()} L</div>
                      <div style={{fontSize:10,color:"#8D8D8D",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{p?p.supplier:"Admin delivery"}{d.notes?" — "+d.notes:""}</div>
                    </div>
                    {d.confirmed
                      ?<span style={{display:"flex",alignItems:"center",gap:4,fontSize:11,fontWeight:700,color:"#24A148",whiteSpace:"nowrap"}}><Check size={13}/>Accepted</span>
                      :readOnly?<span style={{fontSize:11,fontWeight:600,color:"#B45309",whiteSpace:"nowrap"}}>Not accepted yet</span>:<button type="button" onClick={async()=>{try{const row=await db.updateDieselDistribution(d.id,{received_confirmed:true,received_date:new Date().toISOString().split("T")[0],received_by:user?.uid});setDieselDistributions(prev=>prev.map(x=>x.id===d.id?toDD(row):x));await applyAcceptToReading(d,dieselReadings,setDieselReadings,generators);}catch(e){alert("Error: "+e.message);}}} style={{padding:"6px 14px",borderRadius:7,border:"none",background:"#24A148",color:"#fff",fontSize:11,fontWeight:700,cursor:"pointer",whiteSpace:"nowrap"}}>Accept</button>}
                  </div>);})}
              {!distsCountHere&&dayDists.length>0&&<div style={{padding:"8px 12px",background:"#F4F4F4",borderTop:"1px solid #E8ECF1",fontSize:11,color:"#525252"}}>Deliveries go into the main tank and are counted on the <b>generator's</b> reading — this oven records 0 added.</div>}
              {pendingIncoming.length>0&&<div style={{padding:"8px 12px",background:"#FFF4EC",borderTop:"1px solid #FFD7B5",fontSize:11,color:"#8A3800"}}>{pendingIncoming.reduce((s,t)=>s+(t.litres||0),0).toLocaleString()} L sent from another store but not yet accepted - tap <b>Accept</b> to include it in today's reading.</div>}
              {distsCountHere&&pendingDists.length>0&&<div style={{padding:"8px 12px",background:"#FFF4EC",borderTop:"1px solid #FFD7B5",fontSize:11,color:"#8A3800"}}>{pendingDists.reduce((s,d)=>s+(d.litres||0),0).toLocaleString()} L delivered but not yet accepted — tap <b>Accept</b> to include it in today's reading.</div>}
            </div>);
  // grid power on the entry date -- read from the Power (NEPA) tab
  const renderPower=(st)=>{const pw=powerReady?powerOnDay(powerPeriods,st,entryDate):{count:0,ms:0};const mlog=(nepaPeriodLogs||[]).find(n=>n.storeLoc===st&&n.fromDate<=entryDate&&n.toDate>=entryDate);const u=nplUnits(mlog);const goPower=<span onClick={()=>setPageTab("nepa")} style={{color:"#8B5CF6",fontWeight:700,cursor:"pointer",textDecoration:"underline"}}>Power (NEPA) tab</span>;return(<div style={{marginBottom:20}}>
            <div style={{fontSize:13,fontWeight:700,display:"flex",alignItems:"center",gap:6,marginBottom:10}}><div style={{width:22,height:22,borderRadius:"50%",background:"#8B5CF6",color:"#fff",display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,fontWeight:700}}>3</div> NEPA / Power</div>
            {pw.count>0
              ?(<div style={{padding:"10px 14px",borderRadius:10,background:"#F3E5F5",border:"1px solid #D1C4E9",fontSize:13,marginBottom:8}}>Power was on for <b>{fmtDur(pw.ms)}</b> on this day ({pw.count} period{pw.count>1?"s":""} in the on/off log).</div>)
              :(<Field label="Hours of NEPA power on this day"><input style={inp} type="number" step="0.5" placeholder="e.g. 14" value={nepaHours} onChange={e=>setNepaHours(e.target.value)}/>{powerReady&&<div style={{fontSize:10,color:"#8D8D8D",marginTop:2}}>Or tap when power comes on and goes off in the {goPower} - the hours then fill in by themselves.</div>}</Field>)}
            <div style={{fontSize:12,color:"#525252"}}>{u!=null?<>NEPA meter: {mlog.meterOpening.toLocaleString()} to {mlog.meterClosing.toLocaleString()} = <b>{u.toLocaleString()} units</b>{mlog.fromDate!==mlog.toDate?" (since "+fmtDayLabel(mlog.fromDate)+")":""}</>:<>NEPA meter not recorded for this day yet - record it in the {goPower}.</>}</div>
          </div>);};
  // stores whose generators share one tank and are logged together (sharedTankGens)
  const tankGroups=(()=>{const seen=new Set(),out=[];storeGens.forEach(g=>{if(g.assetType==="oven"||seen.has(g.loc))return;seen.add(g.loc);const gs=sharedTankGens(g.loc,generators,dieselReadings,entryDate);if(gs.length)out.push({store:g.loc,gens:gs});});return out;})();
  const inTankGroup=new Set(tankGroups.flatMap(x=>x.gens.map(g=>g.id)));
  const tankGenObjs=tankGens.map(id=>generators.find(x=>x.id===id)).filter(Boolean);
  const tankTitle=tankGenObjs.length?((tankStore||tankGenObjs[0].loc)+" tank"):"";


  // Simple reading history
  if(showHistory){
    const hist=dieselReadings.filter(r=>isStoreStaff?r.storeLoc===userStore:true).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,30);
    return(<div>
      <button onClick={()=>setShowHistory(false)} style={{display:"flex",alignItems:"center",gap:4,background:"none",border:"none",cursor:"pointer",color:P,fontSize:13,fontWeight:600,marginBottom:14}}><ChevronLeft size={16}/> Back to Log</button>
      <div style={{background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",overflow:"hidden"}}>
        <div style={{padding:"16px 20px",borderBottom:"1px solid #E8ECF1"}}><h3 style={{fontSize:15,fontWeight:700,margin:0}}>Recent Readings</h3></div>
        {hist.length===0?<div style={{padding:30,textAlign:"center",color:"#8D8D8D",fontSize:13}}>No readings yet</div>
        :<table style={{width:"100%",borderCollapse:"collapse"}}><thead><tr style={{background:"#F4F4F4"}}>{["Date","Generator","Hours Run","Diesel Level","NEPA","Source"].map(h=>(<th key={h} style={th}>{h}</th>))}</tr></thead>
        <tbody>{hist.map(r=>{const g=generators.find(x=>x.id===r.generatorId);return(<tr key={r.id}><td style={tc}>{r.date}</td><td style={{...tc,fontWeight:600}}>{g?.name||r.generatorId}</td><td style={tc}>{r.hoursRun?r.hoursRun.toFixed(1)+"h":"-"}</td><td style={tc}>{r.dieselLevelActual!=null?r.dieselLevelActual+"L":"-"}</td><td style={tc}>{r.nepaHours?r.nepaHours+"h":"-"}</td><td style={tc}><span style={{fontSize:11,padding:"2px 8px",borderRadius:4,background:r.genSource==="photo"?"#D0E2FF":"#F4F4F4",color:r.genSource==="photo"?P:"#525252",fontWeight:600}}>{r.genSource==="photo"?"Photo":"Manual"}</span></td></tr>);})}</tbody></table>}
      </div>
    </div>);
  }

  return(<div style={{maxWidth:560,margin:"0 auto"}}>
    {/* Header Card */}
    <div style={{background:"linear-gradient(135deg,#0F1A2E,#1A3A6B,#0F62FE)",borderRadius:16,padding:"22px 26px",color:"#fff",marginBottom:18}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
        <div style={{display:"flex",alignItems:"center",gap:12}}>
          <div style={{width:40,height:40,borderRadius:10,background:"rgba(255,255,255,0.15)",display:"flex",alignItems:"center",justifyContent:"center"}}><Droplet size={20}/></div>
          <div><h2 style={{fontSize:18,fontWeight:700,margin:0}}>Daily Diesel Log</h2><div style={{fontSize:12,color:"rgba(255,255,255,0.6)",marginTop:2}}>{new Date().toLocaleDateString("en-NG",{weekday:"long",day:"numeric",month:"long",year:"numeric"})}</div></div>
        </div>
        <button onClick={()=>setShowHistory(true)} style={{background:"rgba(255,255,255,0.12)",border:"none",borderRadius:8,padding:"8px 12px",color:"#fff",fontSize:11,fontWeight:600,cursor:"pointer",display:"flex",alignItems:"center",gap:4}}><Clock size={13}/> History</button>
      </div>
      {isStoreStaff&&userStore&&<div style={{marginTop:12,padding:"10px 14px",background:"rgba(255,255,255,0.08)",borderRadius:8,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <div><div style={{fontSize:11,color:"rgba(255,255,255,0.5)"}}>Your Store</div><div style={{fontSize:14,fontWeight:600}}>{userStore}</div></div>
        {rank&&rank.rank>0&&<div style={{textAlign:"right"}}><div style={{fontSize:11,color:"rgba(255,255,255,0.5)"}}>Efficiency Rank</div><div style={{display:"flex",alignItems:"center",gap:4}}><Trophy size={14} color="#FFD700"/><span style={{fontSize:16,fontWeight:700}}>#{rank.rank}</span><span style={{fontSize:11,color:"rgba(255,255,255,0.5)"}}>of {rank.total}</span></div></div>}
      </div>}
      {todayReadings.length>0&&<div style={{marginTop:10,padding:"8px 12px",background:"rgba(36,161,72,0.2)",borderRadius:8,fontSize:12,display:"flex",alignItems:"center",gap:6}}><CheckCircle size={14} color="#24A148"/><span>{todayReadings.length} reading{todayReadings.length>1?"s":""} submitted today</span></div>}
    </div>

    {/* Page-level tab switcher: Daily Reading | NEPA Period */}
    <div style={{display:"flex",gap:6,marginBottom:14}}>
      <button onClick={()=>setPageTab("daily")} style={{padding:"8px 18px",borderRadius:8,border:pageTab==="daily"?"1.5px solid "+P:"1.5px solid #E0E0E0",background:pageTab==="daily"?"#D0E2FF":"#fff",color:pageTab==="daily"?P:"#525252",fontSize:13,fontWeight:600,cursor:"pointer"}}>Daily Reading</button>
      <button onClick={()=>setPageTab("nepa")} style={{padding:"8px 18px",borderRadius:8,border:pageTab==="nepa"?"1.5px solid #8B5CF6":"1.5px solid #E0E0E0",background:pageTab==="nepa"?"#EDE7F6":"#fff",color:pageTab==="nepa"?"#8B5CF6":"#525252",fontSize:13,fontWeight:600,cursor:"pointer"}}>Power (NEPA)</button>
      <button onClick={()=>setPageTab("transfer")} style={{padding:"8px 18px",borderRadius:8,border:pageTab==="transfer"?"1.5px solid #FF832B":"1.5px solid #E0E0E0",background:pageTab==="transfer"?"#FFF4EC":"#fff",color:pageTab==="transfer"?"#FF832B":"#525252",fontSize:13,fontWeight:600,cursor:"pointer"}}>Transfer Diesel</button>
    </div>

    {/* Step: Select Generator (Daily Reading tab) */}
    {pageTab==="daily"&&step==="select"&&(<div style={{background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",padding:22}}>
      <h3 style={{fontSize:15,fontWeight:700,margin:"0 0 12px"}}>Reading Date</h3>
      <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:8,flexWrap:"wrap"}}>
        <input type="date" value={entryDate} max={todayStr} onChange={e=>setEntryDate(e.target.value)} style={{padding:"8px 12px",borderRadius:8,border:"1px solid #E0E0E0",fontSize:13,fontFamily:"inherit"}}/>
        {isBackdated&&<span style={{fontSize:11,fontWeight:600,padding:"4px 10px",borderRadius:6,background:"#FFF3E0",color:"#E65100",display:"flex",alignItems:"center",gap:4}}><Clock size={12}/>Backdated</span>}
        {entryDate===todayStr&&<span style={{fontSize:11,color:"#8D8D8D"}}>(today)</span>}
      </div>
      {lockInfo.locked&&<div style={{padding:"10px 12px",borderRadius:8,background:"#FFF1F1",border:"1px solid #FFD7DA",color:"#DA1E28",fontSize:12,fontWeight:500,marginBottom:14,display:"flex",alignItems:"center",gap:6}}><AlertTriangle size={14}/>Date locked: {lockInfo.reason}. Contact a Fleet Manager or Super Admin to make changes.</div>}
      {isBackdated&&!lockInfo.locked&&requirePhotoBackdated&&<div style={{padding:"10px 12px",borderRadius:8,background:"#FFF8E1",border:"1px solid #FFE082",color:"#F57F17",fontSize:12,fontWeight:500,marginBottom:14,display:"flex",alignItems:"center",gap:6}}><Camera size={13}/>A generator photo is required for backdated entries.</div>}
      <h3 style={{fontSize:15,fontWeight:700,margin:"16px 0 12px"}}>Select Generator</h3>
      <div style={{display:"flex",flexDirection:"column",gap:8}}>
        {tankGroups.map(tg=>{
          const exs=tg.gens.map(g=>existingForGenDate(g.id)).filter(Boolean);const all=exs.length===tg.gens.length;
          const editable=exs.filter(r=>checkEditWindow(r).canEdit);
          const blocked=lockInfo.locked||(all&&!editable.length);
          const blockMsg=lockInfo.locked?"Date locked: "+lockInfo.reason:(blocked?checkEditWindow(exs[0]).reason:"");
          return(
          <button key={"tank:"+tg.store} onClick={()=>{if(blocked){alert(blockMsg);return;}openTank(tg.store,tg.gens);}} disabled={blocked} title={blockMsg||""}
            style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"14px 16px",borderRadius:10,border:blocked?"1.5px solid #E0E0E0":exs.length?"1.5px solid #FFE082":"1.5px solid #D0E2FF",background:blocked?"#F4F4F4":exs.length?"#FFFBEA":"#F8FAFF",cursor:blocked?"not-allowed":"pointer",textAlign:"left",opacity:blocked?0.55:1}}>
            <div style={{display:"flex",alignItems:"center",gap:12}}>
              <div style={{width:38,height:38,borderRadius:9,background:blocked?"#E0E0E0":exs.length?"#FFE082":"#D0E2FF",display:"flex",alignItems:"center",justifyContent:"center"}}><Droplet size={18} color={blocked?"#8D8D8D":exs.length?"#F57F17":P}/></div>
              <div><div style={{fontSize:14,fontWeight:600,color:blocked?"#8D8D8D":"#161616",display:"flex",alignItems:"center",gap:6,flexWrap:"wrap"}}>{tg.store} tank<span style={{fontSize:9,fontWeight:700,padding:"2px 7px",borderRadius:4,background:"#D0E2FF",color:P,letterSpacing:"0.04em"}}>{tg.gens.length} GENERATORS</span></div><div style={{fontSize:11,color:"#8D8D8D"}}>{tg.gens.map(g=>g.name).join(" + ")}</div><div style={{fontSize:11,color:"#8D8D8D"}}>Tank level once, then each generator's hour meter</div></div>
            </div>
            {blocked?<span style={{fontSize:11,fontWeight:600,color:"#8D8D8D",display:"flex",alignItems:"center",gap:4,textAlign:"right"}}><AlertTriangle size={13}/>{lockInfo.locked?"Locked":"Edit window expired"}</span>
            :all?<span style={{fontSize:11,fontWeight:600,color:"#F57F17",display:"flex",alignItems:"center",gap:4}}><CheckCircle size={13}/>Edit</span>
            :exs.length?<span style={{fontSize:11,fontWeight:600,color:"#F57F17",textAlign:"right"}}>{exs.length} of {tg.gens.length} logged - finish</span>
            :<ChevronRight size={16} color={P}/>}
          </button>);})}
        {storeGens.map(g=>{
          if(inTankGroup.has(g.id))return null;   // logged with the tank above
          const existing=existingForGenDate(g.id);
          // For NEW entries (no existing record): block if the date is locked
          // For EXISTING entries: block if EITHER the date is locked OR the edit window has elapsed
          let blocked=false;let blockMsg=null;let blockLabel="Locked";
          if(existing){
            const edit=checkEditWindow(existing);
            if(!edit.canEdit){blocked=true;blockMsg=edit.reason;blockLabel="Edit window expired";}
            else if(lockInfo.locked&&!isAdmin){blocked=true;blockMsg="Date locked: "+lockInfo.reason;}
          }else{
            if(lockInfo.locked){blocked=true;blockMsg="Date locked: "+lockInfo.reason;}
          }
          return(
          <button key={g.id} onClick={()=>{
            if(blocked){alert(blockMsg);return;}
            if(existing){loadForEdit(existing);return;}
            setEditingId(null);setSelGen(g.id);setStep("input");
            const opn=openingOf(g.id).value;if(opn!=null)setHoursOpening(String(opn));
          }} disabled={blocked}
            title={blockMsg||""}
            style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"14px 16px",borderRadius:10,border:blocked?"1.5px solid #E0E0E0":existing?"1.5px solid #FFE082":"1.5px solid #D0E2FF",background:blocked?"#F4F4F4":existing?"#FFFBEA":"#F8FAFF",cursor:blocked?"not-allowed":"pointer",textAlign:"left",opacity:blocked?0.55:1}}>
            <div style={{display:"flex",alignItems:"center",gap:12}}>
              <div style={{width:38,height:38,borderRadius:9,background:blocked?"#E0E0E0":existing?"#FFE082":"#D0E2FF",display:"flex",alignItems:"center",justifyContent:"center"}}><Zap size={18} color={blocked?"#8D8D8D":existing?"#F57F17":P}/></div>
              <div><div style={{fontSize:14,fontWeight:600,color:blocked?"#8D8D8D":"#161616",display:"flex",alignItems:"center",gap:6}}>{g.name}{g.assetType==="oven"&&<span style={{fontSize:9,fontWeight:700,padding:"2px 7px",borderRadius:4,background:"#EDE7F6",color:"#8B5CF6",letterSpacing:"0.04em"}}>OVEN</span>}</div><div style={{fontSize:11,color:"#8D8D8D"}}>{g.brand} - {g.cap} - {g.loc}</div><div style={{fontSize:11,color:"#8D8D8D"}}>{g.assetType==="oven"?"Log batches + diesel level":`Current: ${g.hrs?.toLocaleString()||0} hrs`}</div></div>
            </div>
            {existing&&blocked?<span style={{fontSize:11,fontWeight:600,color:"#8D8D8D",display:"flex",alignItems:"center",gap:4,textAlign:"right"}}><AlertTriangle size={13}/>{blockLabel}</span>
            :existing?(()=>{const ed=checkEditWindow(existing);return(<span style={{fontSize:11,fontWeight:600,color:"#F57F17",display:"flex",alignItems:"center",gap:4}}><CheckCircle size={13}/>Edit{ed.remainingMin!=null?` (${ed.remainingMin}m left)`:""}</span>);})()
            :blocked?<span style={{fontSize:11,fontWeight:600,color:"#8D8D8D"}}>Locked</span>
            :<ChevronRight size={16} color={P}/>}
          </button>
        );})}
      </div>
      {storeGens.length===0&&<div style={{textAlign:"center",padding:30,color:"#8D8D8D"}}><Zap size={32} style={{opacity:0.3,marginBottom:8}}/><div style={{fontSize:13}}>No generators assigned to {isStoreStaff?"your store":"this location"}</div></div>}
    </div>)}

    {/* Step: Input (Daily Reading tab) */}
    {pageTab==="daily"&&step==="input"&&selectedGen&&(<div>
      <button onClick={()=>{resetForm();}} style={{display:"flex",alignItems:"center",gap:4,background:"none",border:"none",cursor:"pointer",color:P,fontSize:13,fontWeight:600,marginBottom:12}}><ChevronLeft size={16}/> Back</button>

      <div style={{background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",overflow:"hidden"}}>
        {/* Generator info bar */}
        <div style={{padding:"14px 20px",background:"#F8FAFF",borderBottom:"1px solid #E8ECF1",display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:8}}>
          <div><div style={{fontSize:14,fontWeight:700,display:"flex",alignItems:"center",gap:6}}>{selectedGen.name}{editingId&&<span style={{fontSize:10,padding:"2px 8px",borderRadius:4,background:"#FFF3E0",color:"#E65100",fontWeight:700}}>EDITING</span>}{isBackdated&&!editingId&&<span style={{fontSize:10,padding:"2px 8px",borderRadius:4,background:"#FFF3E0",color:"#E65100",fontWeight:700}}>BACKDATED</span>}</div><div style={{fontSize:11,color:"#8D8D8D"}}>{[selectedGen.brand,selectedGen.cap,entryDate].filter(Boolean).join(" - ")}</div></div>
          <div style={{textAlign:"right"}}><div style={{fontSize:11,color:"#8D8D8D"}}>Last Reading{prevReading?` (${prevReading.date})`:""}</div><div style={{fontSize:14,fontWeight:700}}>{!prevReading?"No prior"
            :selectedGen.assetType==="oven"
              ?(prevReading.dieselLevelActual!=null?prevReading.dieselLevelActual.toLocaleString()+" L":(prevReading.batchesProduced!=null?prevReading.batchesProduced+" batches":"Logged"))
              :(prevReading.genHoursClosing!=null?prevReading.genHoursClosing.toLocaleString()+" hrs":(prevReading.dieselLevelActual!=null?prevReading.dieselLevelActual.toLocaleString()+" L":"Logged"))}</div></div>
        </div>
        {lockInfo.locked&&<div style={{padding:"10px 16px",background:"#FFF1F1",borderBottom:"1px solid #FFD7DA",color:"#DA1E28",fontSize:12,fontWeight:500,display:"flex",alignItems:"center",gap:6}}><AlertTriangle size={14}/>Date locked: {lockInfo.reason}. Only Fleet Manager or Super Admin can change.</div>}
        {editingId&&(()=>{const ed=checkEditWindow(dieselReadings.find(r=>r.id===editingId));
          if(!ed.canEdit)return(<div style={{padding:"10px 16px",background:"#FFF1F1",borderBottom:"1px solid #FFD7DA",color:"#DA1E28",fontSize:12,fontWeight:500,display:"flex",alignItems:"center",gap:6}}><AlertTriangle size={14}/>{ed.reason}</div>);
          if(ed.remainingMin!=null&&!isAdmin)return(<div style={{padding:"10px 16px",background:"#FFF8E1",borderBottom:"1px solid #FFE082",color:"#F57F17",fontSize:12,fontWeight:500,display:"flex",alignItems:"center",gap:6}}><Clock size={13}/>Edit window: {ed.remainingMin} min remaining. After that, only Fleet Manager / Super Admin can change.</div>);
          return null;})()}
        {isBackdated&&requirePhotoBackdated&&!editingId&&<div style={{padding:"10px 16px",background:"#FFF8E1",borderBottom:"1px solid #FFE082",color:"#F57F17",fontSize:12,fontWeight:500,display:"flex",alignItems:"center",gap:6}}><Camera size={13}/>Generator photo required for backdated entry.</div>}

        <div style={{padding:20}}>
          {/* Section 1: Generator Meter (hidden for ovens — they have no hour meter) */}
          {selectedGen.assetType!=="oven"&&<div style={{marginBottom:20}}>
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:12}}>
              <div style={{fontSize:13,fontWeight:700,display:"flex",alignItems:"center",gap:6}}><div style={{width:22,height:22,borderRadius:"50%",background:P,color:"#fff",display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,fontWeight:700}}>1</div> Generator Meter</div>
              <div style={{display:"flex",gap:4}}>
                <button onClick={()=>setInputMode("photo")} style={{padding:"4px 10px",borderRadius:6,fontSize:11,fontWeight:600,border:inputMode==="photo"?"1.5px solid "+P:"1.5px solid #E0E0E0",background:inputMode==="photo"?"#D0E2FF":"#fff",color:inputMode==="photo"?P:"#8D8D8D",cursor:"pointer"}}>Photo</button>
                <button onClick={()=>setInputMode("manual")} style={{padding:"4px 10px",borderRadius:6,fontSize:11,fontWeight:600,border:inputMode==="manual"?"1.5px solid "+P:"1.5px solid #E0E0E0",background:inputMode==="manual"?"#D0E2FF":"#fff",color:inputMode==="manual"?P:"#8D8D8D",cursor:"pointer"}}>Manual</button>
              </div>
            </div>

            {inputMode==="photo"&&(<div style={{marginBottom:14}}>
              {!preview?(<div onClick={()=>document.getElementById("diesel-gen-photo").click()} style={{border:"2px dashed #D0E2FF",borderRadius:12,padding:"28px 20px",textAlign:"center",cursor:"pointer",background:"#F8FAFF"}}>
                <Camera size={30} color={P} style={{marginBottom:6}}/><div style={{fontSize:13,fontWeight:600,color:P}}>Tap to take photo</div><div style={{fontSize:11,color:"#8D8D8D",marginTop:3}}>of generator control panel</div></div>)
              :(<div style={{position:"relative"}}><img src={preview} style={{width:"100%",borderRadius:12,maxHeight:220,objectFit:"cover"}}/><button onClick={()=>{setPreview("");setPhoto(null);setHoursClosing("");setAiNotes("");}} style={{position:"absolute",top:8,right:8,background:"rgba(0,0,0,0.6)",border:"none",borderRadius:"50%",width:28,height:28,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer"}}><X size={14} color="#fff"/></button></div>)}
              <input id="diesel-gen-photo" type="file" accept="image/*" capture="environment" style={{display:"none"}} onChange={handleGenPhoto}/>
              {analyzing&&<div style={{display:"flex",alignItems:"center",gap:8,padding:10,background:"#D0E2FF",borderRadius:8,marginTop:10}}><div style={{width:16,height:16,border:"2px solid "+P,borderTop:"2px solid transparent",borderRadius:"50%",animation:"spin 1s linear infinite"}}/><span style={{fontSize:12,fontWeight:600,color:P}}>Analyzing meter...</span></div>}
              {aiNotes&&<div style={{padding:8,background:"#F4F4F4",borderRadius:8,fontSize:11,color:"#525252",marginTop:8}}>AI: {aiNotes}</div>}
            </div>)}

            <div style={{background:"#F8FAFF",borderRadius:10,padding:14,border:"1px solid #D0E2FF"}}>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                <Field label="Opening Hours">{selOpen.value!=null
                  ?(<><input style={{...inp,fontSize:18,fontWeight:700,textAlign:"center",background:"#F4F4F4",color:"#525252"}} type="number" value={selOpen.value} disabled readOnly/><div style={{fontSize:10,color:selOpen.change?"#B45309":"#8D8D8D",marginTop:2}}>{openFrom(selOpen)||<>From {prevReading.date} closing ({prevReading.genHoursClosing.toLocaleString()}) — not editable</>}</div></>)
                  :(<><input style={{...inp,fontSize:18,fontWeight:700,textAlign:"center",background:hoursOpening?"#E8F5E9":"#fff"}} type="number" step={isKhGen(selectedGen)?"0.01":"0.1"} placeholder="0" value={hoursOpening} onChange={e=>setHoursOpening(e.target.value)}/><div style={{fontSize:10,color:"#8D8D8D",marginTop:2}}>First reading — enter starting hours</div></>)}</Field>
                <Field label="Closing Hours *"><input style={{...inp,fontSize:18,fontWeight:700,textAlign:"center"}} type="number" step={isKhGen(selectedGen)?"0.01":"0.1"} placeholder="0" value={hoursClosing} onChange={e=>setHoursClosing(e.target.value)}/></Field>
              </div>
              {isKhGen(selectedGen)&&<div style={{marginTop:10,padding:"8px 10px",background:"#EDF5FF",borderRadius:6,fontSize:11.5,color:"#0043CE",lineHeight:1.5}}>This generator's panel counts in <b>thousands of hours</b> (15.79 = about 15,790 hours). Type exactly what it shows. It only moves once every 10 hours of running, so on most days it won't change - that's normal. This generator is checked month by month, not day by day.</div>}
              {effOpen!=null&&hoursClosing&&parseFloat(hoursClosing)>effOpen&&(
                <div style={{marginTop:10,padding:8,background:"#E8F5E9",borderRadius:6,display:"flex",justifyContent:"space-between",fontSize:12}}>
                  <span style={{color:"#525252"}}>Hours Run Today:</span>
                  <span style={{fontWeight:700,color:"#24A148"}}>{isKhGen(selectedGen)?`about ${Math.round((parseFloat(hoursClosing)-effOpen)*meterScaleOf(selectedGen)).toLocaleString()}`:(parseFloat(hoursClosing)-effOpen).toFixed(1)} hours</span>
                </div>
              )}
            </div>
          </div>}

          {/* Section: Bread Batches (ovens only) */}
          {selectedGen.assetType==="oven"&&<div style={{marginBottom:20}}>
            <div style={{fontSize:13,fontWeight:700,display:"flex",alignItems:"center",gap:6,marginBottom:10}}><div style={{width:22,height:22,borderRadius:"50%",background:"#8B5CF6",color:"#fff",display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,fontWeight:700}}>1</div> Bread Production</div>
            <div style={{display:"grid",gridTemplateColumns:pansReady?"1fr 1fr":"1fr",gap:12}}>
              <Field label="Batches Produced Today *"><input style={{...inp,fontSize:18,fontWeight:700,textAlign:"center"}} type="number" step="1" placeholder="e.g. 32" value={batches} onChange={e=>setBatches(e.target.value)}/></Field>
              {pansReady&&<Field label="Pans Fired Today"><input style={{...inp,fontSize:18,fontWeight:700,textAlign:"center"}} type="number" step="1" min="0" placeholder="0 if none" value={pans} onChange={e=>setPans(e.target.value)}/></Field>}
            </div>
            {pansReady&&<div style={{fontSize:11,color:"#8D8D8D",marginTop:-6,marginBottom:6}}>Pans fired with the oven's diesel use it too - each pan counts like a batch.</div>}
            {batches&&dieselLevel&&(()=>{
              const prev=getPrevReading(selGen);
              const cons=prev?.dieselLevelActual!=null?prev.dieselLevelActual+autoAdded-parseFloat(dieselLevel):null;
              const units=(parseFloat(batches)||0)+(pansReady?(parseFloat(pans)||0):0);
              const perUnit=cons&&units>0?cons/units:null;
              const withPans=pansReady&&parseFloat(pans)>0;
              return perUnit&&perUnit>0?(<div style={{marginTop:8,padding:8,background:"#EDE7F6",borderRadius:6,display:"flex",justifyContent:"space-between",fontSize:12}}><span style={{color:"#525252"}}>Diesel per {withPans?"batch/pan":"batch"}:</span><span style={{fontWeight:700,color:"#8B5CF6"}}>{perUnit.toFixed(2)} L{withPans?" per batch/pan":"/batch"}</span></div>):null;
            })()}
          </div>}

          {/* Section 2: Diesel Level */}
          <div style={{marginBottom:20}}>
            <div style={{fontSize:13,fontWeight:700,display:"flex",alignItems:"center",gap:6,marginBottom:10}}><div style={{width:22,height:22,borderRadius:"50%",background:"#FF832B",color:"#fff",display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,fontWeight:700}}>2</div> Diesel Level</div>
            {/* Diesel level photo (tank/dipstick) */}
            <div style={{marginBottom:12}}>
              {!tankPreview?(<div onClick={()=>document.getElementById("diesel-tank-photo").click()} style={{border:"2px dashed #FFD7B5",borderRadius:12,padding:"22px 16px",textAlign:"center",cursor:"pointer",background:"#FFF4EC"}}>
                <Camera size={26} color="#FF832B" style={{marginBottom:4}}/><div style={{fontSize:12,fontWeight:600,color:"#FF832B"}}>Photo of diesel tank / dipstick</div><div style={{fontSize:10,color:"#8D8D8D",marginTop:2}}>Optional but recommended</div></div>)
              :(<div style={{position:"relative"}}><img src={tankPreview} style={{width:"100%",borderRadius:12,maxHeight:180,objectFit:"cover"}}/><button onClick={()=>{setTankPreview("");setTankPhoto(null);}} style={{position:"absolute",top:6,right:6,background:"rgba(0,0,0,0.6)",border:"none",borderRadius:"50%",width:24,height:24,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer"}}><X size={12} color="#fff"/></button></div>)}
              <input id="diesel-tank-photo" type="file" accept="image/*" capture="environment" style={{display:"none"}} onChange={handleTankPhoto}/>
            </div>
            <Field label="Current Level (Litres) *"><input style={inp} type="number" placeholder="e.g. 150" value={dieselLevel} onChange={e=>setDieselLevel(e.target.value)}/></Field>
            {/* Diesel Received — admin deliveries for this date. Accept a delivery
                to confirm receipt and add it to today's reading (acceptance-gated). */}
            {renderReceived(autoAdded,onOtherGen>0&&<div style={{padding:"8px 12px",borderTop:"1px solid #F0F2F5",fontSize:11.5,color:"#525252"}}>{onOtherGen.toLocaleString()} L is already counted on {[...new Set(sameDayOther.filter(r=>r.dieselAdded>0).map(r=>(generators.find(x=>x.id===r.generatorId)||{}).name||"the other generator"))].join(", ")}'s reading today - both generators use the same tank, so it is not counted again.</div>)}
            {dieselLevel&&selectedGen.tank>0&&(()=>{
              const pct=Math.min(100,Math.round(parseFloat(dieselLevel)/selectedGen.tank*100));
              return(<div style={{marginTop:8}}>
                <div style={{height:10,borderRadius:5,background:"#E0E0E0",overflow:"hidden"}}><div style={{height:"100%",borderRadius:5,background:pct>50?"#24A148":pct>20?"#FF832B":"#DA1E28",width:pct+"%",transition:"width 0.3s"}}/></div>
                <div style={{fontSize:11,color:"#8D8D8D",marginTop:3}}>{dieselLevel}L of {selectedGen.tank}L tank ({pct}%)</div>
              </div>);
            })()}
            {/* Theoretical comparison */}
            {hoursOpening&&hoursClosing&&dieselLevel&&(()=>{
              const theoretical=calcTheoretical();
              if(!theoretical)return null;
              return(<div style={{marginTop:10,padding:10,borderRadius:8,background:"#FFF8E1",border:"1px solid #FFE082",fontSize:12}}>
                <div style={{fontWeight:600,color:"#F57F17",marginBottom:4}}>Theoretical Consumption</div>
                <div style={{display:"flex",justifyContent:"space-between"}}><span>Expected usage:</span><span style={{fontWeight:700}}>{Math.round(theoretical)}L for {(parseFloat(hoursClosing)-parseFloat(hoursOpening)).toFixed(1)} hrs</span></div>
              </div>);
            })()}
          </div>

          {/* Section 3: grid power (hidden for ovens) -- read from the Power (NEPA) tab */}
          {selectedGen.assetType!=="oven"&&renderPower(selectedGen.loc||userStore||"")}

          {/* Notes */}
          <Field label="Notes (optional)"><input style={inp} placeholder="e.g. generator serviced today" value={notes} onChange={e=>setNotes(e.target.value)}/></Field>

          {msg&&<div style={{marginTop:10,padding:10,borderRadius:8,background:msg.startsWith("Error")?"#DA1E2818":"#D0E2FF",color:msg.startsWith("Error")?"#DA1E28":P,fontSize:12,fontWeight:500}}>{msg}</div>}

          {(()=>{const editLocked=editingId&&!checkEditWindow(dieselReadings.find(r=>r.id===editingId)).canEdit;
            const disabled=(!hoursClosing&&!dieselLevel)||saving||lockInfo.locked||editLocked;
            return readOnly?<div style={{marginTop:16,padding:"12px",borderRadius:10,background:"#F4F4F4",color:"#525252",fontSize:13,textAlign:"center"}}>View only - your role ({user?.role}) cannot record readings.</div>:(
              <button onClick={handleSave} disabled={disabled}
                style={{width:"100%",marginTop:16,padding:"14px",borderRadius:10,border:"none",background:disabled?"#C6C6C6":P,color:"#fff",fontSize:14,fontWeight:700,cursor:disabled?"not-allowed":"pointer"}}>
                {saving?"Saving...":lockInfo.locked?"Date Locked":editLocked?"Edit Window Expired":editingId?"Update Reading":"Submit Reading"}
              </button>
            );})()}
        </div>
      </div>
    </div>)}

    {/* Step: one tank, two or more generators (Daily Reading tab) */}
    {pageTab==="daily"&&step==="tank"&&tankGenObjs.length>1&&(()=>{
      const rows=tankGenObjs.map(tankRow);
      const lockedLv=rows.find(x=>!x.write&&x.ex.dieselLevelActual!=null);
      const lvNum=lockedLv?lockedLv.ex.dieselLevelActual:numOrNull(dieselLevel);
      const c=tankCalc(rows,lvNum);
      const editLocked=!rows.some(x=>x.write);
      const disabled=saving||lockInfo.locked||editLocked;
      const hint={fontSize:10,color:"#8D8D8D",marginTop:2};
      const big={...inp,fontSize:18,fontWeight:700,textAlign:"center"};
      return(<div>
      <button onClick={()=>{resetForm();}} style={{display:"flex",alignItems:"center",gap:4,background:"none",border:"none",cursor:"pointer",color:P,fontSize:13,fontWeight:600,marginBottom:12}}><ChevronLeft size={16}/> Back</button>
      <div style={{background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",overflow:"hidden"}}>
        <div style={{padding:"14px 20px",background:"#F8FAFF",borderBottom:"1px solid #E8ECF1",display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:8}}>
          <div><div style={{fontSize:14,fontWeight:700,display:"flex",alignItems:"center",gap:6}}>{tankTitle}{tankEdit&&<span style={{fontSize:10,padding:"2px 8px",borderRadius:4,background:"#FFF3E0",color:"#E65100",fontWeight:700}}>EDITING</span>}{isBackdated&&!tankEdit&&<span style={{fontSize:10,padding:"2px 8px",borderRadius:4,background:"#FFF3E0",color:"#E65100",fontWeight:700}}>BACKDATED</span>}</div><div style={{fontSize:11,color:"#8D8D8D"}}>{tankGenObjs.map(g=>g.name).join(" + ")} - {entryDate}</div></div>
          <div style={{textAlign:"right"}}><div style={{fontSize:11,color:"#8D8D8D"}}>Last tank reading{c.prev?` (${c.prev.date})`:""}</div><div style={{fontSize:14,fontWeight:700}}>{!c.prev?"No prior":c.prevLevel!=null?c.prevLevel.toLocaleString()+" L":"No level typed"}</div></div>
        </div>
        {lockInfo.locked&&<div style={{padding:"10px 16px",background:"#FFF1F1",borderBottom:"1px solid #FFD7DA",color:"#DA1E28",fontSize:12,fontWeight:500,display:"flex",alignItems:"center",gap:6}}><AlertTriangle size={14}/>Date locked: {lockInfo.reason}. Only Fleet Manager or Super Admin can change.</div>}
        {isBackdated&&requirePhotoBackdated&&!tankEdit&&<div style={{padding:"10px 16px",background:"#FFF8E1",borderBottom:"1px solid #FFE082",color:"#F57F17",fontSize:12,fontWeight:500,display:"flex",alignItems:"center",gap:6}}><Camera size={13}/>Backdated: take a photo of the hour meter of each generator that ran (or of the tank).</div>}

        <div style={{padding:20}}>
          <div style={{padding:"10px 12px",borderRadius:8,background:"#EDF5FF",color:"#0043CE",fontSize:12,lineHeight:1.5,marginBottom:16}}>These generators use <b>one tank</b>. Type the tank level <b>once</b>, then each generator's hour meter. If a generator was off all day, tick <b>Didn't run today</b>.</div>

          {/* Section 1: an hour meter per generator */}
          <div style={{marginBottom:20}}>
            <div style={{fontSize:13,fontWeight:700,display:"flex",alignItems:"center",gap:6,marginBottom:10}}><div style={{width:22,height:22,borderRadius:"50%",background:P,color:"#fff",display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,fontWeight:700}}>1</div> Hour Meters</div>
            {rows.map((x,i)=>{const g=x.g,t=x.t;return(<div key={g.id} style={{border:"1px solid #D0E2FF",borderRadius:10,padding:12,marginBottom:10,background:"#F8FAFF"}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8,marginBottom:8,flexWrap:"wrap"}}>
                <div style={{fontSize:13,fontWeight:700,display:"flex",alignItems:"center",gap:6}}><Zap size={14} color={P}/>{g.name}</div>
                {!x.write?<span style={{fontSize:11,fontWeight:600,color:"#8D8D8D"}}>Saved{x.ex.createdAt?" at "+fmtClock(x.ex.createdAt):""} - can't be changed now</span>
                :<label style={{display:"flex",alignItems:"center",gap:6,fontSize:12,fontWeight:600,color:t.off?"#24A148":"#525252",cursor:"pointer"}}><input type="checkbox" checked={!!t.off} onChange={e=>setTR(g.id,{off:e.target.checked})}/>Didn't run today</label>}
              </div>
              {!x.write
                ?<div style={{fontSize:12,color:"#525252"}}>Hour meter {x.ex.genHoursOpening!=null?x.ex.genHoursOpening.toLocaleString():"-"} to {x.ex.genHoursClosing!=null?x.ex.genHoursClosing.toLocaleString():"-"}{x.ex.hoursRun>0?` (ran ${x.ex.hoursRun.toFixed(1)} h)`:""}</div>
                :<>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                  <Field label="Opening Hours">{x.meter
                    ?<><input style={{...big,background:"#F4F4F4",color:"#525252"}} type="number" value={x.open} disabled readOnly/><div style={x.opn.change?{...hint,color:"#B45309"}:hint}>{openFrom(x.opn)||<>From {x.own.date} closing - not editable</>}</div></>
                    :<><input style={{...big,background:t.open?"#E8F5E9":"#fff"}} type="number" step="0.1" placeholder="0" value={t.open||""} onChange={e=>setTR(g.id,{open:e.target.value})}/><div style={hint}>No hour meter reading on record yet - type the starting hours, or leave both empty if it has no working meter</div></>}</Field>
                  <Field label={x.meter?"Closing Hours *":"Closing Hours"}>{t.off
                    ?<input style={{...big,background:"#F4F4F4",color:"#525252"}} type="number" value={x.open!=null?x.open:""} disabled readOnly/>
                    :<input style={big} type="number" step="0.1" placeholder="0" value={t.close||""} onChange={e=>setTR(g.id,{close:e.target.value})}/>}</Field>
                </div>
                {t.off?<div style={{marginTop:8,padding:8,background:"#F4F4F4",borderRadius:6,fontSize:12,color:"#525252"}}>Off all day{x.open!=null?` - the meter stays at ${x.open.toLocaleString()}`:""}.</div>
                :x.hrs!=null&&x.hrs>0?<div style={{marginTop:8,padding:8,background:"#E8F5E9",borderRadius:6,display:"flex",justifyContent:"space-between",gap:8,fontSize:12}}><span style={{color:"#525252"}}>Ran today:</span><span style={{fontWeight:700,color:"#24A148"}}>{x.hrs.toFixed(1)} hours - should burn about {Math.round(x.hrs*tankRateOf(g.id)).toLocaleString()} L</span></div>
                :null}
                <div style={{marginTop:8,display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}>
                  {t.preview&&<img src={t.preview} alt="" style={{width:52,height:52,objectFit:"cover",borderRadius:6,border:"1px solid #E0E0E0"}}/>}
                  <button type="button" onClick={()=>document.getElementById("tank-gen-photo-"+i).click()} style={{display:"flex",alignItems:"center",gap:5,padding:"6px 12px",borderRadius:7,border:"1.5px solid #D0E2FF",background:"#fff",color:P,fontSize:11,fontWeight:600,cursor:"pointer"}}><Camera size={13}/>{t.preview?"Retake meter photo":"Photo of hour meter"}</button>
                  {t.photo&&<button type="button" onClick={()=>setTR(g.id,{photo:null,preview:x.ex?.genPhotoUrl||""})} style={{background:"none",border:"none",color:"#8D8D8D",fontSize:11,cursor:"pointer",textDecoration:"underline"}}>Remove</button>}
                  <input id={"tank-gen-photo-"+i} type="file" accept="image/*" capture="environment" style={{display:"none"}} onChange={e=>handleTankGenPhoto(g.id,e)}/>
                </div>
                </>}
            </div>);})}
          </div>

          {/* Section 2: the tank, once */}
          <div style={{marginBottom:20}}>
            <div style={{fontSize:13,fontWeight:700,display:"flex",alignItems:"center",gap:6,marginBottom:10}}><div style={{width:22,height:22,borderRadius:"50%",background:"#FF832B",color:"#fff",display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,fontWeight:700}}>2</div> Diesel Level (the one tank)</div>
            <div style={{marginBottom:12}}>
              {!tankPreview?(<div onClick={()=>document.getElementById("tank-level-photo").click()} style={{border:"2px dashed #FFD7B5",borderRadius:12,padding:"22px 16px",textAlign:"center",cursor:"pointer",background:"#FFF4EC"}}>
                <Camera size={26} color="#FF832B" style={{marginBottom:4}}/><div style={{fontSize:12,fontWeight:600,color:"#FF832B"}}>Photo of diesel tank / gauge</div><div style={{fontSize:10,color:"#8D8D8D",marginTop:2}}>Optional but recommended</div></div>)
              :(<div style={{position:"relative"}}><img src={tankPreview} alt="" style={{width:"100%",borderRadius:12,maxHeight:180,objectFit:"cover"}}/><button onClick={()=>{setTankPreview("");setTankPhoto(null);}} style={{position:"absolute",top:6,right:6,background:"rgba(0,0,0,0.6)",border:"none",borderRadius:"50%",width:24,height:24,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer"}}><X size={12} color="#fff"/></button></div>)}
              <input id="tank-level-photo" type="file" accept="image/*" capture="environment" style={{display:"none"}} onChange={handleTankPhoto}/>
            </div>
            {lockedLv
              ?<div style={{padding:"10px 12px",borderRadius:8,background:"#F4F4F4",fontSize:13}}>Tank level: <b>{lockedLv.ex.dieselLevelActual.toLocaleString()} L</b><div style={hint}>Saved earlier on {lockedLv.g.name}'s reading - it can't be changed now.</div></div>
              :<Field label="Tank Level Now (Litres) *"><input style={inp} type="number" placeholder="e.g. 1500" value={dieselLevel} onChange={e=>setDieselLevel(e.target.value)}/><div style={hint}>Type it once - it is saved for every generator.</div></Field>}
            {renderReceived(c.added,c.added>0&&<div style={{padding:"8px 12px",borderTop:"1px solid #F0F2F5",fontSize:11.5,color:"#525252"}}>Counted once for the tank - not again on each generator.</div>)}
            {c.used!=null&&(<div style={{marginTop:10,padding:10,borderRadius:8,background:c.flag?"#FFF3E0":"#F7F8FC",border:c.flag?"1px solid #FFE0B2":"1px solid #E8ECF1",fontSize:12,lineHeight:1.6}}>
              <div>Tank: {c.prevLevel.toLocaleString()} L ({c.prev.date}){c.added>0?` + ${c.added.toLocaleString()} L received`:""}{c.out>0?` - ${Math.round(c.out).toLocaleString()} L moved out`:""} - {lvNum.toLocaleString()} L now = <b>{Math.round(c.used).toLocaleString()} L used</b></div>
              {c.theo>0?<div style={{color:c.flag?"#E65100":"#525252"}}>The generators' hours explain about <b>{Math.round(c.theo).toLocaleString()} L</b>{c.flag?` - ${Math.abs(Math.round(c.gap)).toLocaleString()} L ${c.gap<0?"more":"less"} than that. The reading will be flagged for review.`:"."}</div>
              :<div style={{color:"#525252"}}>No running hours typed yet.</div>}
            </div>)}
          </div>

          {/* Section 3: grid power */}
          {renderPower(c.store)}

          <Field label="Notes (optional)"><input style={inp} placeholder="e.g. Generator 2 serviced today" value={notes} onChange={e=>setNotes(e.target.value)}/></Field>

          {msg&&<div style={{marginTop:10,padding:10,borderRadius:8,background:msg.startsWith("Error")?"#DA1E2818":"#D0E2FF",color:msg.startsWith("Error")?"#DA1E28":P,fontSize:12,fontWeight:500}}>{msg}</div>}

          {readOnly?<div style={{marginTop:16,padding:"12px",borderRadius:10,background:"#F4F4F4",color:"#525252",fontSize:13,textAlign:"center"}}>View only - your role ({user?.role}) cannot record readings.</div>
          :<button onClick={handleSaveTank} disabled={disabled} style={{width:"100%",marginTop:16,padding:"14px",borderRadius:10,border:"none",background:disabled?"#C6C6C6":P,color:"#fff",fontSize:14,fontWeight:700,cursor:disabled?"not-allowed":"pointer"}}>
            {saving?"Saving...":lockInfo.locked?"Date Locked":editLocked?"Edit Window Expired":tankEdit?"Update Reading":"Submit Reading"}
          </button>}
        </div>
      </div>
    </div>);})()}

    {/* Step: Done (Daily Reading tab) */}
    {pageTab==="daily"&&step==="done"&&(<div style={{background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",padding:30,textAlign:"center"}}>
      <div style={{width:56,height:56,borderRadius:"50%",background:"#E8F5E9",display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 14px"}}><CheckCircle size={28} color="#24A148"/></div>
      <h3 style={{fontSize:17,fontWeight:700,margin:"0 0 6px"}}>{editingId||tankEdit?"Reading Updated!":"Reading Submitted!"}</h3>
      <div style={{fontSize:13,color:"#8D8D8D",marginBottom:6}}>{tankGenObjs.length?tankTitle+" ("+tankGenObjs.map(g=>g.name).join(" + ")+")":selectedGen?.name} - {entryDate}</div>
      {msg&&msg.includes("WARNING")&&<div style={{padding:10,borderRadius:8,background:"#FFF3E0",border:"1px solid #FFE0B2",color:"#E65100",fontSize:12,fontWeight:500,margin:"12px 0",textAlign:"left"}}><div style={{display:"flex",alignItems:"center",gap:6,marginBottom:4}}><AlertTriangle size={14}/><span style={{fontWeight:700}}>Discrepancy Detected</span></div>{msg}</div>}
      <div style={{display:"flex",gap:10,justifyContent:"center",marginTop:18}}>
        <button onClick={resetForm} style={{padding:"10px 24px",borderRadius:9,border:"1.5px solid #E0E0E0",background:"#fff",color:"#525252",fontSize:13,fontWeight:600,cursor:"pointer"}}>Back</button>
        <button onClick={()=>setShowHistory(true)} style={{padding:"10px 24px",borderRadius:9,border:"none",background:P,color:"#fff",fontSize:13,fontWeight:600,cursor:"pointer"}}>View History</button>
      </div>
    </div>)}

    {/* NEPA Period Tab */}
    {pageTab==="nepa"&&<NepaPeriodSection user={user} nepaPeriodLogs={nepaPeriodLogs} setNepaPeriodLogs={setNepaPeriodLogs} locations={locations} appSettings={appSettings} powerPeriods={powerPeriods} setPowerPeriods={setPowerPeriods} powerReady={powerReady}/>}

    {/* Transfer Diesel Tab */}
    {pageTab==="transfer"&&<TransferSection storeTransfersReady={storeTransfersReady} tanksFor={st=>activeTanks(st,generators,dieselReadings)} onAccept={(t,tank)=>acceptStoreTransfer(t,user,setDieselTransfers,dieselReadings,setDieselReadings,generators,tank).catch(e=>alert("Error: "+e.message))} user={user} generators={generators} vehicles={vehicles} dieselTransfers={dieselTransfers} setDieselTransfers={setDieselTransfers} locations={locations} appSettings={appSettings} dieselLocks={dieselLocks}/>}
  </div>);
}

// ============================================
// TRANSFER DIESEL SECTION - inside Diesel Log page
// Tracks diesel moved OUT of a store tank/generator into a vehicle or
// the bakery oven, so it stops being counted as generator consumption.
// ============================================
function TransferSection({user,generators,vehicles,dieselTransfers,setDieselTransfers,locations,appSettings,dieselLocks,storeTransfersReady,onAccept,tanksFor}){
  const isStoreStaff=user?.role==="Store Staff";
  const isAdmin=user?.role==="Super Admin"||user?.role==="Fleet Manager";
  const readOnly=isReadOnlyRole(user);
  const userStore=user?.store_location||"";
  const todayStr=new Date().toISOString().split("T")[0];
  const autoLockDays=Number(appSettings?.diesel_auto_lock_days??1);
  const [showForm,setShowForm]=useState(false);
  const [storeLoc,setStoreLoc]=useState(isStoreStaff?userStore:"");
  const [date,setDate]=useState(todayStr);
  const [sourceGen,setSourceGen]=useState("");
  const [destType,setDestType]=useState("vehicle");
  const [destId,setDestId]=useState("");
  const [destLabel,setDestLabel]=useState("");
  const [destStoreSel,setDestStoreSel]=useState("");   // the store receiving the diesel (dest_type 'store')
  const [litres,setLitres]=useState("");
  const [notes,setNotes]=useState("");
  const [saving,setSaving]=useState(false);
  const [msg,setMsg]=useState("");

  const visible=(dieselTransfers||[]).filter(t=>isStoreStaff?(t.storeLoc===userStore||isIncoming(t,userStore)):true).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,100);
  const storeGens=(generators||[]).filter(g=>g.loc===(isStoreStaff?userStore:storeLoc));
  const sourceOpts=storeGens.filter(g=>g.assetType!=="oven");
  const ovenOpts=storeGens.filter(g=>g.assetType==="oven");
  // The source tank must be set, otherwise the transfer is orphaned and never
  // subtracted from that generator's consumption (readings then falsely flag).
  // Auto-pick the store's generator tank -- with two generators either one, as
  // they share the tank (tankKeyFn; Akure 1's transfers went in with no source
  // once its second generator arrived) -- or, at an oven-only store, the oven.
  const defaultSource=sourceOpts.length>=1?sourceOpts[0].id:(ovenOpts.length===1?ovenOpts[0].id:"");
  const genName=(id)=>(generators||[]).find(g=>g.id===id)?.name||(vehicles||[]).find(v=>v.id===id)?.name||id;

  const dateLocked=(()=>{
    if(isAdmin)return null;
    if(date>todayStr)return "Future dates not allowed";
    const diff=Math.round((new Date(todayStr)-new Date(date))/864e5);
    if(diff>autoLockDays)return `Auto-locked (older than ${autoLockDays} day${autoLockDays===1?"":"s"})`;
    const ml=(dieselLocks||[]).find(l=>(!l.storeLoc||l.storeLoc===(isStoreStaff?userStore:storeLoc))&&date>=l.fromDate&&date<=l.toDate);
    return ml?(ml.reason||"Locked by admin"):null;
  })();

  const resetForm=()=>{setDate(todayStr);setSourceGen("");setDestType("vehicle");setDestId("");setDestLabel("");setDestStoreSel("");setLitres("");setNotes("");setMsg("");if(!isStoreStaff)setStoreLoc("");};

  const handleSave=async()=>{
    const loc=isStoreStaff?userStore:storeLoc;
    if(!loc){setMsg("Store is required.");return;}
    if(!litres||parseFloat(litres)<=0){setMsg("Litres must be greater than 0.");return;}
    if(destType==="vehicle"&&!destId&&!destLabel.trim()){setMsg("Pick a vehicle or type its name/plate.");return;}
    if(destType==="oven"&&!destId){setMsg("Pick the oven.");return;}
    if(destType==="store"&&!destStoreSel){setMsg("Pick the store receiving the diesel.");return;}
    if(destType==="store"&&destStoreSel===loc){setMsg("A store cannot send diesel to itself.");return;}
    if(dateLocked){setMsg("Cannot save: "+dateLocked);return;}
    setSaving(true);setMsg("");
    try{
      const destName=destType==="vehicle"
        ?((vehicles||[]).find(v=>v.id===destId)?.name||destLabel.trim())
        :destType==="oven"?(genName(destId)||"Oven"):destType==="store"?destStoreSel:(destLabel.trim()||"Other");
      // at the receiving store the diesel lands in its main tank: the generator, or the oven at an oven-only store
      const destTank=destType==="store"?(((generators||[]).find(g=>g.loc===destStoreSel&&g.assetType!=="oven")||(generators||[]).find(g=>g.loc===destStoreSel)||{}).id||null):null;
      const row=await db.addDieselTransfer(fromDT({
        date,storeLoc:loc,sourceGenId:sourceGen||defaultSource||null,destType,
        destId:destType==="store"?destTank:(destId||null),destLabel:destName,litres:parseFloat(litres),...(destType==="store"?{destStore:destStoreSel}:{}),
        notes,recordedBy:user?.uid||null
      }));
      if(row)setDieselTransfers(prev=>[toDT(row),...prev]);
      setShowForm(false);resetForm();
    }catch(e){setMsg("Error: "+e.message);}
    setSaving(false);
  };

  const handleDelete=async(id)=>{
    if(!confirm("Delete this transfer?"))return;
    try{await db.deleteDieselTransfer(id);setDieselTransfers(prev=>prev.filter(t=>t.id!==id));}
    catch(e){alert("Error: "+e.message);}
  };

  return(<div>
    {!showForm&&<div style={{background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",overflow:"hidden"}}>
      <div style={{padding:"16px 20px",borderBottom:"1px solid #E8ECF1",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <div><h3 style={{fontSize:15,fontWeight:700,margin:0}}>Diesel Transfers</h3><div style={{fontSize:11,color:"#8D8D8D",marginTop:2}}>Diesel given to vehicles, moved to the oven or sent to another store — kept separate from generator consumption</div></div>
        {!readOnly&&<button onClick={()=>{resetForm();setShowForm(true);}} style={{padding:"8px 14px",borderRadius:8,border:"none",background:"#FF832B",color:"#fff",fontSize:12,fontWeight:600,cursor:"pointer",display:"flex",alignItems:"center",gap:5}}><Plus size={13}/>New Transfer</button>}
      </div>
      {visible.length===0?<div style={{padding:30,textAlign:"center",color:"#8D8D8D",fontSize:13}}>No transfers recorded yet</div>
      :<div style={{overflow:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",minWidth:640}}><thead><tr style={{background:"#F4F4F4"}}>{["Date","Store","From","To","Litres","Notes",""].map(h=>(<th key={h} style={th}>{h}</th>))}</tr></thead>
      <tbody>{visible.map(t=>(<tr key={t.id} style={{borderBottom:"1px solid #F4F4F4"}}>
        <td style={{...tc,whiteSpace:"nowrap"}}>{t.date}</td>
        <td style={tc}>{t.storeLoc}</td>
        <td style={tc}>{t.sourceGenId?genName(t.sourceGenId):"Store tank"}</td>
        <td style={{...tc,fontWeight:600}}>{t.destType==="store"&&<div style={{fontSize:10,fontWeight:700,marginBottom:2,color:t.confirmed?"#24A148":"#B45309",display:"flex",alignItems:"center",gap:6,flexWrap:"wrap"}}>{t.confirmed?"Accepted by "+t.destStore+(tanksFor&&tanksFor(t.destStore).length>1?" (into "+(genName(transferTankOf(t,generators))||"main tank")+")":""):isStoreStaff&&isIncoming(t,userStore)?"Sent to you by "+t.storeLoc+" - waiting for you to accept":"Waiting for "+t.destStore+" to accept"}{!t.confirmed&&isStoreStaff&&isIncoming(t,userStore)&&onAccept&&<AcceptTransferButton small t={t} tanks={tanksFor?tanksFor(t.destStore):[]} onAccept={onAccept}/>}</div>}<span style={{display:"inline-flex",alignItems:"center",gap:6}}>{t.destLabel||genName(t.destId)||"-"}<span style={{fontSize:9,fontWeight:700,padding:"2px 6px",borderRadius:4,background:t.destType==="vehicle"?"#D0E2FF":t.destType==="oven"?"#EDE7F6":"#F4F4F4",color:t.destType==="vehicle"?P:t.destType==="oven"?"#8B5CF6":"#525252"}}>{(t.destType||"other").toUpperCase()}</span></span></td>
        <td style={{...tc,fontWeight:700,color:"#FF832B"}}>{t.litres.toLocaleString()} L</td>
        <td style={{...tc,fontSize:11,color:"#8D8D8D",maxWidth:180}}>{t.notes||""}</td>
        <td style={tc}>{isAdmin&&<button onClick={()=>handleDelete(t.id)} style={{padding:"4px 8px",borderRadius:5,border:"1px solid #E0E0E0",background:"#fff",cursor:"pointer"}}><Trash2 size={12} color="#DA1E28"/></button>}</td>
      </tr>))}</tbody></table></div>}
    </div>}

    {showForm&&<div style={{background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",padding:22}}>
      <button onClick={()=>{setShowForm(false);resetForm();}} style={{display:"flex",alignItems:"center",gap:4,background:"none",border:"none",cursor:"pointer",color:"#FF832B",fontSize:13,fontWeight:600,marginBottom:14}}><ChevronLeft size={16}/> Back to List</button>
      <h3 style={{fontSize:16,fontWeight:700,margin:"0 0 16px"}}>New Diesel Transfer</h3>
      <div style={{display:"grid",gridTemplateColumns:isMob()?"1fr":"1fr 1fr",gap:12,marginBottom:6}}>
        <Field label="Store *">
          {isStoreStaff?<input style={{...inp,background:"#F4F4F4"}} value={userStore} disabled/>
          :<select style={inp} value={storeLoc} onChange={e=>{setStoreLoc(e.target.value);setSourceGen("");setDestId("");}}><option value="">Select store...</option>{(locations||[]).map(l=>(<option key={l} value={l}>{l}</option>))}</select>}
        </Field>
        <Field label="Date *"><input type="date" style={inp} value={date} max={todayStr} onChange={e=>setDate(e.target.value)}/></Field>
        <Field label="From (source tank) *"><select style={inp} value={sourceGen||defaultSource} onChange={e=>setSourceGen(e.target.value)}>{!defaultSource&&<option value="">-- pick the source tank --</option>}{sourceOpts.map(g=>(<option key={g.id} value={g.id}>{g.name}</option>))}{ovenOpts.map(g=>(<option key={g.id} value={g.id}>{g.name} (oven tank)</option>))}</select></Field>
        <Field label="Transfer To *">
          <div style={{display:"flex",gap:4,marginBottom:6}}>
            {[["vehicle","Vehicle"],["oven","Oven"],["other","Other"],...(storeTransfersReady?[["store","Another store"]]:[])].filter(([k])=>k!=="oven"||ovenOpts.length>0).map(([k,l])=>(
              <button key={k} onClick={()=>{setDestType(k);setDestId("");setDestLabel("");setDestStoreSel("");}} style={{padding:"5px 12px",borderRadius:6,fontSize:11,fontWeight:600,border:destType===k?"1.5px solid #FF832B":"1.5px solid #E0E0E0",background:destType===k?"#FFF4EC":"#fff",color:destType===k?"#FF832B":"#8D8D8D",cursor:"pointer"}}>{l}</button>
            ))}
          </div>
          {destType==="vehicle"&&<><select style={inp} value={destId} onChange={e=>setDestId(e.target.value)}><option value="">Select vehicle...</option>{(vehicles||[]).map(v=>(<option key={v.id} value={v.id}>{v.name}{v.plate?` (${v.plate})`:""}</option>))}</select>
            {!destId&&<input style={{...inp,marginTop:6}} placeholder="...or type vehicle name / plate" value={destLabel} onChange={e=>setDestLabel(e.target.value)}/>}</>}
          {destType==="oven"&&<select style={inp} value={destId} onChange={e=>setDestId(e.target.value)}><option value="">Select oven...</option>{ovenOpts.map(g=>(<option key={g.id} value={g.id}>{g.name}</option>))}</select>}
          {destType==="other"&&<input style={inp} placeholder="Describe destination" value={destLabel} onChange={e=>setDestLabel(e.target.value)}/>}
          {destType==="store"&&<><select style={inp} value={destStoreSel} onChange={e=>setDestStoreSel(e.target.value)}><option value="">Select the store receiving it...</option>{(locations||[]).filter(l=>l!==(isStoreStaff?userStore:storeLoc)).map(l=>(<option key={l} value={l}>{l}</option>))}</select>
            <div style={{fontSize:11,color:"#8D8D8D",marginTop:4}}>The other store accepts it in their Diesel Log, like a delivery. Until then it shows as waiting.</div></>}
        </Field>
        <Field label="Litres *"><input style={{...inp,fontSize:18,fontWeight:700,textAlign:"center"}} type="number" placeholder="e.g. 45" value={litres} onChange={e=>setLitres(e.target.value)}/></Field>
        <Field label="Notes"><input style={inp} placeholder="Optional" value={notes} onChange={e=>setNotes(e.target.value)}/></Field>
      </div>
      {dateLocked&&<div style={{marginBottom:10,padding:10,borderRadius:8,background:"#FFF1F1",border:"1px solid #FFD7DA",color:"#DA1E28",fontSize:12,fontWeight:500,display:"flex",alignItems:"center",gap:6}}><AlertTriangle size={14}/>Date locked: {dateLocked}</div>}
      {msg&&<div style={{marginBottom:10,padding:10,borderRadius:8,background:msg.startsWith("Error")?"#DA1E2818":"#FFF8E1",color:msg.startsWith("Error")?"#DA1E28":"#F57F17",fontSize:12,fontWeight:500}}>{msg}</div>}
      <button onClick={handleSave} disabled={saving||!!dateLocked} style={{width:"100%",padding:"12px",borderRadius:10,border:"none",background:(saving||dateLocked)?"#C6C6C6":"#FF832B",color:"#fff",fontSize:14,fontWeight:700,cursor:(saving||dateLocked)?"not-allowed":"pointer"}}>{saving?"Saving...":"Save Transfer"}</button>
    </div>}
  </div>);
}

// ============================================
// NEPA PERIOD SECTION - inside Diesel Log page
// Custom date-range NEPA tracking (separate from daily readings)
// ============================================
function NepaPeriodSection({user,nepaPeriodLogs,setNepaPeriodLogs,locations,appSettings,powerPeriods,setPowerPeriods,powerReady}){
  // Power (NEPA) tab, per store: (1) a live power on/off log -- staff tap when
  // NEPA comes on and goes off, the app adds up the hours; (2) the daily NEPA
  // meter reading, opening carried from the last closing (like the generator
  // hour meter) so staff type one number; (3) the history. Meter readings are
  // nepa_period_logs rows (from_date..to_date: one day, or the days since the
  // last reading); on/off times are power_periods rows.
  const isStoreStaff=user?.role==="Store Staff";
  const isAdmin=user?.role==="Super Admin"||user?.role==="Fleet Manager";
  const canWrite=isStoreStaff||isAdmin;
  const editWindowMinutes=Number(appSettings?.diesel_edit_window_minutes??60);
  const canEditEntry=(entry)=>{
    if(isAdmin)return true;
    if(!entry||!entry.createdAt)return true;
    return (Date.now()-new Date(entry.createdAt).getTime())/60000<=editWindowMinutes;
  };
  const userStore=user?.store_location||"";
  const todayStr=ngDate(Date.now());
  const yesterdayStr=ngDate(Date.now()-864e5);
  const purple="#8B5CF6";
  const card={background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",padding:isMob()?16:20,marginBottom:14};
  const btn=(bg)=>({padding:"10px 18px",borderRadius:8,border:"none",background:bg,color:"#fff",fontSize:13,fontWeight:700,cursor:"pointer"});
  const ghost={padding:"6px 12px",borderRadius:8,border:"1.5px solid #E0E0E0",background:"#fff",fontSize:12,fontWeight:600,cursor:"pointer",color:"#525252"};
  const note=(bg,fg)=>({padding:"8px 12px",borderRadius:8,background:bg,color:fg,fontSize:12,marginBottom:10});
  const [store,setStore]=useState(isStoreStaff?userStore:"");
  const ms=iso=>new Date(iso).getTime();

  // ---- (1) power on/off log -------------------------------------------------
  const sp=(powerPeriods||[]).filter(p=>p.storeLoc===store);
  const openP=sp.find(p=>!p.offAt);
  const [pending,setPending]=useState(null);   // {kind:"on"|"off", time:"HH:MM"}
  const [viewDate,setViewDate]=useState(todayStr);
  const [addP,setAddP]=useState(null);         // {id?, date, on, off, open?}
  const [busy,setBusy]=useState(false);
  const [pmsg,setPmsg]=useState("");
  const overlaps=(a,b,exceptId)=>sp.some(p=>p.id!==exceptId&&ms(p.onAt)<b&&(p.offAt?ms(p.offAt):Infinity)>a);
  const periodErr=(e)=>/one_open/.test(e?.message||"")?"Power is already marked ON at this store (from another phone). Refresh the page to see it.":"Not saved: "+(e?.message||e);
  const savePending=async()=>{
    if(!pending?.time){setPmsg("Enter the time.");return;}
    const t=atLocal(todayStr,pending.time);
    if(t>Date.now()+5*6e4){setPmsg("That time is later than now.");return;}
    if(pending.kind==="on"&&overlaps(t,t+1)){setPmsg("Power is already logged as ON at that time. Check today's list below.");return;}
    if(pending.kind==="off"&&t<=ms(openP.onAt)){setPmsg("Power went off before it came on? Check the time.");return;}
    setBusy(true);setPmsg("");
    try{
      if(pending.kind==="on"){const saved=await db.addPowerPeriod({store_location:store,on_at:new Date(t).toISOString()});setPowerPeriods(prev=>[toPW(saved),...prev]);}
      else{const saved=await db.updatePowerPeriod(openP.id,{off_at:new Date(t).toISOString()});setPowerPeriods(prev=>prev.map(p=>p.id===openP.id?toPW(saved):p));}
      setPending(null);setViewDate(todayStr);
    }catch(e){setPmsg(periodErr(e));}
    setBusy(false);
  };
  const saveAdd=async()=>{
    if(!addP?.on||(!addP.open&&!addP.off)){setPmsg(addP?.open?"Enter the time power came on.":"Enter both times.");return;}
    const a=atLocal(addP.date,addP.on);
    let b=addP.open?null:atLocal(addP.date,addP.off);
    if(b!=null&&b<=a)b+=864e5; // went off after midnight
    if(a>Date.now()+5*6e4||(b!=null&&b>Date.now()+5*6e4)){setPmsg(addP.open?"That time is later than now.":"The OFF time is later than now. For power that is still on, use the Power came ON button.");return;}
    if(overlaps(a,b??Date.now(),addP.id)){setPmsg("That overlaps a period already logged. Change that one instead.");return;}
    setBusy(true);setPmsg("");
    try{
      const body=addP.open?{on_at:new Date(a).toISOString()}:{on_at:new Date(a).toISOString(),off_at:new Date(b).toISOString()};
      if(addP.id){const saved=await db.updatePowerPeriod(addP.id,body);setPowerPeriods(prev=>prev.map(p=>p.id===addP.id?toPW(saved):p));}
      else{const saved=await db.addPowerPeriod({store_location:store,...body});setPowerPeriods(prev=>[toPW(saved),...prev]);}
      setAddP(null);
    }catch(e){setPmsg(periodErr(e));}
    setBusy(false);
  };
  const delPeriod=async(p)=>{
    if(!confirm("Delete this power period ("+fmtClock(p.onAt)+(p.offAt?" to "+fmtClock(p.offAt):", still on")+")?"))return;
    try{await db.deletePowerPeriod(p.id);setPowerPeriods(prev=>prev.filter(x=>x.id!==p.id));}catch(e){setPmsg(periodErr(e));}
  };
  // staff may fix periods that started today or yesterday; managers any
  const canTouch=(p)=>isAdmin||(isStoreStaff&&ngDate(ms(p.onAt))>=yesterdayStr);
  const [vd0,vd1]=dayBounds(viewDate);
  const dayPeriods=sp.filter(p=>(p.offAt?ms(p.offAt):Date.now())>vd0&&ms(p.onAt)<vd1).sort((a,b)=>a.onAt.localeCompare(b.onAt));
  const dayTot=powerOnDay(powerPeriods,store,viewDate);

  // ---- (2) daily NEPA meter reading ----------------------------------------
  const storeLogs=(nepaPeriodLogs||[]).filter(n=>n.storeLoc===store).sort((a,b)=>b.toDate.localeCompare(a.toDate));
  const [editId,setEditId]=useState(null);
  const [mDate,setMDate]=useState(todayStr);
  const [mOpen,setMOpen]=useState("");
  const [mClose,setMClose]=useState("");
  const [mHours,setMHours]=useState("");
  const [photo,setPhoto]=useState(null);
  const [preview,setPreview]=useState("");
  const [notes,setNotes]=useState("");
  const [saving,setSaving]=useState(false);
  const [msg,setMsg]=useState("");
  const editing=editId?(nepaPeriodLogs||[]).find(n=>n.id===editId):null;
  const prevLog=storeLogs.find(n=>n.id!==editId&&n.toDate<mDate);
  const carried=!editing&&prevLog&&prevLog.meterClosing!=null?prevLog.meterClosing:null;
  const already=!editing&&storeLogs.find(n=>n.fromDate<=mDate&&n.toDate>=mDate);
  const fromDate=editing?editing.fromDate:(prevLog&&nextDayStr(prevLog.toDate)<mDate?nextDayStr(prevLog.toDate):mDate);
  const span=daysFromTo(fromDate,mDate);
  const sumLog=(st,days)=>powerReady?days.reduce((acc,d)=>{const x=powerOnDay(powerPeriods,st,d);return{ms:acc.ms+x.ms,count:acc.count+x.count};},{ms:0,count:0}):{ms:0,count:0};
  const logSpan=sumLog(store,span);
  const openVal=carried!=null?carried:(mOpen===""?null:parseFloat(mOpen));
  const closeVal=mClose===""?null:parseFloat(mClose);
  const units=(openVal!=null&&closeVal!=null&&!isNaN(openVal)&&!isNaN(closeVal))?Math.round((closeVal-openVal)*10)/10:null;
  const hoursVal=logSpan.count>0?Math.round(logSpan.ms/36e4)/10:(mHours===""?null:parseFloat(mHours));
  const resetMeter=()=>{setEditId(null);setMDate(todayStr);setMOpen("");setMClose("");setMHours("");setPhoto(null);setPreview("");setNotes("");};
  const startEdit=(n)=>{
    if(!isStoreStaff)setStore(n.storeLoc);
    setEditId(n.id);setMDate(n.toDate);
    setMOpen(n.meterOpening!=null?String(n.meterOpening):"");setMClose(n.meterClosing!=null?String(n.meterClosing):"");
    const h=nplHours(n);setMHours(h!=null?String(h):"");
    setPreview(n.photoUrl||"");setPhoto(null);setNotes(n.notes||"");setMsg("");
    window.scrollTo({top:0,behavior:"smooth"});
  };
  const handlePhoto=(e)=>{
    const file=e.target.files?.[0];if(!file)return;
    setPhoto(file);
    const reader=new FileReader();
    reader.onload=(ev)=>setPreview(ev.target.result);
    reader.readAsDataURL(file);
  };
  const saveMeter=async()=>{
    if(!store){setMsg("Choose the store first.");return;}
    if(already){setMsg("This date is already recorded"+(already.fromDate!==already.toDate?" ("+fmtDayLabel(already.fromDate)+" to "+fmtDayLabel(already.toDate)+")":"")+". Change it in the list below.");return;}
    if(closeVal==null&&hoursVal==null){setMsg("Enter the meter reading (or the hours of power, if this store has no meter).");return;}
    if((closeVal!=null&&isNaN(closeVal))||(openVal!=null&&isNaN(openVal))){setMsg("Meter readings must be numbers.");return;}
    if(closeVal!=null&&openVal==null){setMsg("This is the first meter reading for this store - enter the opening reading too.");return;}
    if(editing&&!canEditEntry(editing)){setMsg(`Edit window expired (more than ${editWindowMinutes} min). Ask a Fleet Manager or Super Admin.`);return;}
    if(units!=null&&units<0&&!confirm(`The closing reading (${closeVal.toLocaleString()}) is LOWER than the opening (${openVal.toLocaleString()}). A meter cannot go backwards unless it was replaced.\n\nSave anyway?`))return;
    if(units!=null&&units>3000*span.length&&!confirm(`That is ${units.toLocaleString()} units in ${span.length} day${span.length>1?"s":""} - far more than usual. Check for a missing decimal point.\n\nSave anyway?`))return;
    setSaving(true);setMsg("");
    try{
      let photoUrl=preview&&!photo?preview:"";
      if(photo){
        const up=await uploadMeterPhoto(photo,"nepa-period",store);
        if(up.error&&!confirmWithoutPhoto("NEPA meter photo",up.error)){setSaving(false);return;}
        photoUrl=up.url||"";
      }
      const record=fromNPL({storeLoc:store,fromDate,toDate:mDate,totalHours:hoursVal,meterOpening:openVal,meterClosing:closeVal,photoUrl,notes,submittedBy:user?.uid||null});
      if(editing){const saved=await db.updateNepaPeriodLog(editing.id,record);setNepaPeriodLogs(prev=>prev.map(n=>n.id===editing.id?toNPL(saved):n));}
      else{const saved=await db.addNepaPeriodLog(record);setNepaPeriodLogs(prev=>[toNPL(saved),...prev]);}
      resetMeter();setMsg("Saved.");
    }catch(e){setMsg("Error: "+e.message);}
    setSaving(false);
  };
  const handleDelete=async(id)=>{
    if(!confirm("Delete this NEPA meter reading?"))return;
    try{await db.deleteNepaPeriodLog(id);setNepaPeriodLogs(prev=>prev.filter(n=>n.id!==id));if(editId===id)resetMeter();}
    catch(e){alert("Error: "+e.message);}
  };

  // ---- (3) history ------------------------------------------------------------
  const [showAll,setShowAll]=useState(false);
  const visible=(nepaPeriodLogs||[]).filter(n=>isStoreStaff?n.storeLoc===userStore:(!store||n.storeLoc===store)).sort((a,b)=>b.toDate.localeCompare(a.toDate)||b.fromDate.localeCompare(a.fromDate));
  const shown=showAll?visible:visible.slice(0,60);
  const rowPower=(n)=>{const x=sumLog(n.storeLoc,daysFromTo(n.fromDate,n.toDate));if(x.count)return fmtDur(x.ms);const h=nplHours(n);return h!=null?h.toFixed(1)+" h":"-";};

  return(<div>
    {!isStoreStaff&&<div style={{...card,display:"flex",alignItems:"center",gap:10,flexWrap:"wrap"}}>
      <span style={{fontSize:13,fontWeight:700}}>Store</span>
      <select style={{...inp,maxWidth:260}} value={store} onChange={e=>{setStore(e.target.value);setPending(null);setAddP(null);resetMeter();setMsg("");setPmsg("");}}><option value="">All stores (history only)</option>{(locations||[]).map(l=>(<option key={l} value={l}>{l}</option>))}</select>
      {!store&&<span style={{fontSize:12,color:"#8D8D8D"}}>Choose a store to log power or a meter reading.</span>}
    </div>}

    {store&&!powerReady&&isAdmin&&<div style={note("#FFF8E1","#7A4F00")}>The power on/off log needs a one-time database update: run <b>supabase/migrations/20261006_power_periods.sql</b> in the Supabase SQL editor.</div>}

    {store&&powerReady&&<div style={card}>
      <h3 style={{fontSize:15,fontWeight:700,margin:0}}>Power on/off</h3>
      <div style={{fontSize:11,color:"#8D8D8D",marginTop:2}}>Tap the button when NEPA power comes on and again when it goes off. The app adds up the hours.</div>
      <div style={{marginTop:14,padding:14,borderRadius:12,background:openP?"#E8F5E9":"#F4F4F4",border:"1px solid "+(openP?"#A5D6A7":"#E0E0E0"),display:"flex",alignItems:"center",justifyContent:"space-between",gap:12,flexWrap:"wrap"}}>
        <div><div style={{fontSize:16,fontWeight:800,color:openP?"#1B5E20":"#525252"}}>{openP?"Power is ON":"Power is OFF"}</div>
          <div style={{fontSize:12,color:"#525252",marginTop:2}}>{openP?<>since {fmtClock(openP.onAt)}{ngDate(ms(openP.onAt))!==todayStr?" ("+fmtDayLabel(ngDate(ms(openP.onAt)))+")":""} - {fmtDur(Date.now()-ms(openP.onAt))} so far</>:"No power logged as on right now"}</div></div>
        {canWrite&&!pending&&<button onClick={()=>{setPmsg("");setAddP(null);setPending({kind:openP?"off":"on",time:nowHM()});}} style={btn(openP?"#DA1E28":"#24A148")}>{openP?"Power went OFF":"Power came ON"}</button>}
      </div>
      {pending&&<div style={{marginTop:12,display:"flex",alignItems:"flex-end",gap:8,flexWrap:"wrap"}}>
        <Field label={pending.kind==="on"?"Power came on at":"Power went off at"}><input type="time" style={{...inp,width:140}} value={pending.time} onChange={e=>setPending({...pending,time:e.target.value})}/></Field>
        <button disabled={busy} onClick={savePending} style={{...btn(purple),marginBottom:14}}>{busy?"Saving...":"Save"}</button>
        <button onClick={()=>setPending(null)} style={{...ghost,marginBottom:14}}>Cancel</button>
      </div>}
      <div style={{marginTop:16,display:"flex",alignItems:"center",justifyContent:"space-between",gap:8,flexWrap:"wrap"}}>
        <div style={{fontSize:13,fontWeight:700}}>{viewDate===todayStr?"Today":fmtDayLabel(viewDate)}: power on for <span style={{color:purple}}>{fmtDur(dayTot.ms)}</span></div>
        <input type="date" style={{...inp,width:170,padding:"6px 10px"}} value={viewDate} max={todayStr} onChange={e=>{setViewDate(e.target.value||todayStr);setAddP(null);setPmsg("");}}/>
      </div>
      {dayPeriods.length===0?<div style={{fontSize:12,color:"#8D8D8D",padding:"10px 0"}}>No power logged for this day.</div>
      :<div style={{marginTop:6}}>{dayPeriods.map(p=>(<div key={p.id} style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8,padding:"8px 0",borderBottom:"1px solid #F4F4F4",fontSize:13,flexWrap:"wrap"}}>
        <div>On <b>{fmtClock(p.onAt)}</b>{ngDate(ms(p.onAt))!==viewDate?" ("+fmtDayLabel(ngDate(ms(p.onAt)))+")":""} - off <b>{p.offAt?fmtClock(p.offAt):"still on"}</b>{p.offAt&&ngDate(ms(p.offAt))!==viewDate?" ("+fmtDayLabel(ngDate(ms(p.offAt)))+")":""} <span style={{color:"#8D8D8D"}}>{fmtDur((p.offAt?ms(p.offAt):Date.now())-ms(p.onAt))}</span></div>
        {canTouch(p)&&<div style={{display:"flex",gap:6}}><button style={ghost} onClick={()=>{setPmsg("");setPending(null);setAddP({id:p.id,date:ngDate(ms(p.onAt)),on:fmtClock(p.onAt),off:p.offAt?fmtClock(p.offAt):"",open:!p.offAt});}}>Change</button><button style={{...ghost,color:"#DA1E28"}} onClick={()=>delPeriod(p)}>Delete</button></div>}
      </div>))}</div>}
      {canWrite&&!addP&&<button style={{...ghost,marginTop:10}} onClick={()=>{setPmsg("");setPending(null);setAddP({date:viewDate,on:"",off:""});}}>+ Add a period you forgot to log</button>}
      {addP&&<div style={{marginTop:10,padding:12,borderRadius:10,background:"#FAF7FF",border:"1px solid #E9DDFE"}}>
        <div style={{fontSize:12,fontWeight:700,marginBottom:8}}>{addP.id?"Change this period":"Add a period for "+(addP.date===todayStr?"today":fmtDayLabel(addP.date))}</div>
        <div style={{display:"flex",gap:8,flexWrap:"wrap",alignItems:"flex-end"}}>
          <Field label="Came on at"><input type="time" style={{...inp,width:140}} value={addP.on} onChange={e=>setAddP({...addP,on:e.target.value})}/></Field>
          {!addP.open&&<Field label="Went off at"><input type="time" style={{...inp,width:140}} value={addP.off} onChange={e=>setAddP({...addP,off:e.target.value})}/></Field>}
          <button disabled={busy} onClick={saveAdd} style={{...btn(purple),marginBottom:14}}>{busy?"Saving...":"Save"}</button>
          <button onClick={()=>setAddP(null)} style={{...ghost,marginBottom:14}}>Cancel</button>
        </div>
        {!addP.open&&<div style={{fontSize:11,color:"#8D8D8D"}}>If it went off after midnight, just enter the morning time - it counts as the next day.</div>}
      </div>}
      {pmsg&&<div style={{...note("#FFF8E1","#7A4F00"),marginTop:10,marginBottom:0}}>{pmsg}</div>}
    </div>}

    {store&&canWrite&&<div style={card}>
      <h3 style={{fontSize:15,fontWeight:700,margin:0}}>{editing?"Change NEPA meter reading":"NEPA meter reading"}</h3>
      <div style={{fontSize:11,color:"#8D8D8D",marginTop:2,marginBottom:12}}>Read the meter at about the same time every day. The last closing reading is the new opening, so you only type today's number.</div>
      <div style={{display:"grid",gridTemplateColumns:isMob()?"1fr":"1fr 1fr 1fr",gap:12}}>
        <Field label="Date"><input type="date" style={inp} value={mDate} max={todayStr} disabled={!!editing} onChange={e=>{setMDate(e.target.value||todayStr);setMsg("");}}/></Field>
        <Field label="Opening">{carried!=null
          ?(<><input style={{...inp,background:"#F4F4F4",color:"#525252"}} value={carried.toLocaleString()} disabled readOnly/><div style={{fontSize:10,color:"#8D8D8D",marginTop:2}}>From {fmtDayLabel(prevLog.toDate)} closing - not editable</div></>)
          :(<><input type="number" step="0.1" style={inp} placeholder="Meter reading" value={mOpen} onChange={e=>setMOpen(e.target.value)}/>{!editing&&<div style={{fontSize:10,color:"#8D8D8D",marginTop:2}}>First reading - enter the opening too</div>}</>)}</Field>
        <Field label="Closing (reading now)"><input type="number" step="0.1" style={{...inp,fontWeight:700}} placeholder="Meter reading" value={mClose} onChange={e=>setMClose(e.target.value)}/></Field>
      </div>
      {span.length>1&&!editing&&!already&&<div style={note("#FFF8E1","#7A4F00")}>No meter reading since {fmtDayLabel(prevLog.toDate)}, so this one covers {span.length} days ({fmtDayLabel(fromDate)} to {fmtDayLabel(mDate)}).</div>}
      {already&&<div style={note("#EDF5FF","#0043CE")}>The meter is already recorded for {mDate===todayStr?"today":fmtDayLabel(mDate)}. To correct it, tap Change in the list below.</div>}
      <div style={{display:"flex",gap:18,flexWrap:"wrap",padding:"10px 14px",borderRadius:10,background:"#FAF7FF",border:"1px solid #E9DDFE",marginBottom:12,fontSize:13}}>
        <div>Units used: <b style={{color:units!=null&&units<0?"#DA1E28":purple}}>{units!=null?units.toLocaleString():"-"}</b></div>
        <div>Power on: {logSpan.count>0?<><b style={{color:purple}}>{fmtDur(logSpan.ms)}</b><span style={{color:"#8D8D8D"}}> (from the on/off log)</span></>:<span style={{color:"#8D8D8D"}}>not logged</span>}</div>
      </div>
      {logSpan.count===0&&<Field label="Hours of power (only if you did not use the on/off log)"><input type="number" step="0.5" style={{...inp,maxWidth:220}} placeholder="e.g. 14" value={mHours} onChange={e=>setMHours(e.target.value)}/></Field>}
      <Field label="Notes"><input style={inp} placeholder="Optional" value={notes} onChange={e=>setNotes(e.target.value)}/></Field>
      <div style={{marginBottom:14}}>
        {!preview?(<div onClick={()=>document.getElementById("nepa-period-photo").click()} style={{border:"2px dashed #D1C4E9",borderRadius:12,padding:"16px",textAlign:"center",cursor:"pointer",background:"#F3E5F5"}}>
          <Camera size={22} color={purple} style={{marginBottom:2}}/><div style={{fontSize:12,fontWeight:600,color:purple}}>Photo of the NEPA meter (optional)</div></div>)
        :(<div style={{position:"relative"}}><img src={preview} style={{width:"100%",borderRadius:12,maxHeight:200,objectFit:"cover"}}/><button onClick={()=>{setPreview("");setPhoto(null);}} style={{position:"absolute",top:6,right:6,background:"rgba(0,0,0,0.6)",border:"none",borderRadius:"50%",width:24,height:24,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer"}}><X size={12} color="#fff"/></button></div>)}
        <input id="nepa-period-photo" type="file" accept="image/*" capture="environment" style={{display:"none"}} onChange={handlePhoto}/>
      </div>
      {msg&&<div style={note(msg.startsWith("Error")?"#FFF1F1":msg==="Saved."?"#DEFBE6":"#FFF8E1",msg.startsWith("Error")?"#DA1E28":msg==="Saved."?"#0E6027":"#7A4F00")}>{msg}</div>}
      <div style={{display:"flex",gap:8}}>
        <button onClick={saveMeter} disabled={saving||!!already} style={{...btn(saving||already?"#C6C6C6":purple),flex:1,padding:"12px"}}>{saving?"Saving...":editing?"Save changes":"Save meter reading"}</button>
        {editing&&<button onClick={()=>{resetMeter();setMsg("");}} style={ghost}>Cancel</button>}
      </div>
    </div>}

    <div style={{background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",overflow:"hidden"}}>
      <div style={{padding:"14px 20px",borderBottom:"1px solid #E8ECF1"}}><h3 style={{fontSize:15,fontWeight:700,margin:0}}>NEPA meter history</h3><div style={{fontSize:11,color:"#8D8D8D",marginTop:2}}>Units = closing minus opening. Power on = from the on/off log where it was used.</div></div>
      {visible.length===0?<div style={{padding:30,textAlign:"center",color:"#8D8D8D",fontSize:13}}>No NEPA meter readings yet</div>
      :<div style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse"}}><thead><tr style={{background:"#F4F4F4"}}>{["Date",...(!isStoreStaff&&!store?["Store"]:[]),"Meter","Units","Power on","Photo",""].map(h=>(<th key={h} style={th}>{h}</th>))}</tr></thead>
      <tbody>{shown.map(n=>{const u=nplUnits(n);const allowed=canWrite&&canEditEntry(n);return(<tr key={n.id} style={{background:editId===n.id?"#FAF7FF":"transparent"}}>
        <td style={{...tc,whiteSpace:"nowrap"}}>{fmtDayLabel(n.toDate)}{n.fromDate!==n.toDate&&<div style={{fontSize:10,color:"#8D8D8D"}}>since {fmtDayLabel(n.fromDate)}</div>}</td>
        {!isStoreStaff&&!store&&<td style={tc}>{n.storeLoc}</td>}
        <td style={{...tc,whiteSpace:"nowrap"}}>{n.meterOpening!=null&&n.meterClosing!=null?n.meterOpening.toLocaleString()+" to "+n.meterClosing.toLocaleString():"-"}</td>
        <td style={{...tc,fontWeight:700,color:u!=null&&u<0?"#DA1E28":purple}}>{u!=null?u.toLocaleString():"-"}</td>
        <td style={tc}>{rowPower(n)}</td>
        <td style={tc}>{n.photoUrl?<a href={n.photoUrl} target="_blank" rel="noreferrer" style={{color:purple,fontSize:12}}>View</a>:"-"}</td>
        <td style={{...tc,whiteSpace:"nowrap"}}>{allowed&&<><button style={ghost} onClick={()=>startEdit(n)}>Change</button> <button style={{...ghost,color:"#DA1E28"}} onClick={()=>handleDelete(n.id)}>Delete</button></>}</td>
      </tr>);})}</tbody></table></div>}
      {visible.length>shown.length&&<div style={{padding:12,textAlign:"center"}}><button style={ghost} onClick={()=>setShowAll(true)}>Show all {visible.length}</button></div>}
    </div>
  </div>);
}

// ============================================
// STAFF DASHBOARD PAGE - Supply, History, Generators, Reports
// ============================================
function StaffDashboardPage({generators,dieselReadings,setDieselReadings,dieselDistributions,setDieselDistributions,dieselPurchases,dieselStock,user,dieselTransfers,setDieselTransfers,storeTransfersReady,gasCylinders,setGasCylinders,gasSupplyReady}){
  const [gasBusy,setGasBusy]=useState(false);   // accepting gas (banner below); before any early return
  const userStore=user?.store_location||"";
  const isStoreStaff=user?.role==="Store Staff";
  const readOnly=isReadOnlyRole(user);
  const myStore=isStoreStaff?userStore:null;
  const nowD=new Date();const defMonthStart=new Date(nowD.getFullYear(),nowD.getMonth(),1).toISOString().split("T")[0];const defMonthEnd=new Date(nowD.getFullYear(),nowD.getMonth()+1,0).toISOString().split("T")[0];
  const [dashTab,setDashTab]=useState("supply");
  const [dFrom,setDFrom]=useState(defMonthStart);const [dTo,setDTo]=useState(defMonthEnd);const [quickFilter,setQuickFilter]=useState("month");
  const [rFrom,setRFrom]=useState(defMonthStart);const [rTo,setRTo]=useState(nowD.toISOString().split("T")[0]);const [rTab,setRTab]=useState("readings");const [rGen,setRGen]=useState("");
  const [showReports,setShowReports]=useState(false);

  const applyQuick=(q)=>{setQuickFilter(q);const t=new Date();if(q==="7d"){setDFrom(new Date(t-7*864e5).toISOString().split("T")[0]);setDTo(t.toISOString().split("T")[0]);}else if(q==="30d"){setDFrom(new Date(t-30*864e5).toISOString().split("T")[0]);setDTo(t.toISOString().split("T")[0]);}else if(q==="month"){setDFrom(new Date(t.getFullYear(),t.getMonth(),1).toISOString().split("T")[0]);setDTo(new Date(t.getFullYear(),t.getMonth()+1,0).toISOString().split("T")[0]);}else if(q==="prev"){setDFrom(new Date(t.getFullYear(),t.getMonth()-1,1).toISOString().split("T")[0]);setDTo(new Date(t.getFullYear(),t.getMonth(),0).toISOString().split("T")[0]);}else if(q==="year"){setDFrom(new Date(t.getFullYear(),0,1).toISOString().split("T")[0]);setDTo(t.toISOString().split("T")[0]);}else if(q==="prevyear"){setDFrom(new Date(t.getFullYear()-1,0,1).toISOString().split("T")[0]);setDTo(new Date(t.getFullYear()-1,11,31).toISOString().split("T")[0]);}};
  const inRange=(d)=>d>=dFrom&&d<=dTo;
  const myDists=(dieselDistributions||[]).filter(d=>(myStore?d.storeLoc===myStore:true)&&inRange(d.date)).sort((a,b)=>b.date.localeCompare(a.date));
  const myReadings=dieselReadings.filter(r=>(myStore?r.storeLoc===myStore:true)&&inRange(r.date));
  const allDists=(dieselDistributions||[]).filter(d=>myStore?d.storeLoc===myStore:true);
  const allReadings=dieselReadings.filter(r=>myStore?r.storeLoc===myStore:true);
  const totalReceived=myDists.reduce((s,d)=>s+d.litres,0);
  const totalConsumed=myReadings.reduce((s,r)=>s+(r.usedL||0),0);
  const totalHoursRun=myReadings.reduce((s,r)=>s+(r.hoursRun||0),0);
  // Diesel in Tank = the latest recorded level per asset, summed. This is the
  // store's real balance (what's physically there). Ledger-style balances
  // (received − consumed, added − consumed) drift from the tank and mislead —
  // especially for locally-buying stores whose purchases aren't distributions.
  // Per TANK: a store's generators share one, so their levels are not added up.
  const tankRows=(()=>{const byT={};allReadings.forEach(r=>{const k=r.tank||r.generatorId;const b=byT[k];if(r.dieselLevelActual!=null&&(!b||r.date>b.date||(r.date===b.date&&String(r.createdAt||"")>String(b.createdAt||""))))byT[k]=r;});return Object.values(byT);})();
  const tankTotal=tankRows.reduce((s,r)=>s+r.dieselLevelActual,0);
  const tankAsOf=tankRows.length?tankRows.map(r=>r.date).sort().slice(-1)[0]:null;
  // Per-generator breakdown
  const genMap={};myReadings.forEach(r=>{if(!genMap[r.generatorId])genMap[r.generatorId]={hrs:0,consumed:0,readings:0};genMap[r.generatorId].hrs+=(r.hoursRun||0);genMap[r.generatorId].consumed+=(r.usedL||0);genMap[r.generatorId].readings++;});
  const genBreakdown=Object.entries(genMap).map(([gid,d])=>{const g=generators.find(x=>x.id===gid);return{id:gid,name:g?.name||gid,...d,rate:d.hrs>0?(d.consumed/d.hrs):0};}).sort((a,b)=>b.consumed-a.consumed);
  // Daily chart data
  const dayMap={};myReadings.forEach(r=>{if(!dayMap[r.date])dayMap[r.date]={consumed:0,hrs:0};dayMap[r.date].consumed+=(r.usedL||0);dayMap[r.date].hrs+=(r.hoursRun||0);});
  const chartData=Object.entries(dayMap).sort((a,b)=>a[0].localeCompare(b[0])).map(([date,d])=>({date:date.slice(5),consumed:Math.round(d.consumed*10)/10,hrs:Math.round(d.hrs*10)/10}));

  // Reports export functions
  const inR=(d)=>d>=rFrom&&d<=rTo;
  const myGenIds=new Set(dieselReadings.filter(r=>myStore?r.storeLoc===myStore:true).map(r=>r.generatorId));
  const rGenOpts=(generators||[]).filter(g=>myGenIds.has(g.id));
  const rReadings=dieselReadings.filter(r=>(myStore?r.storeLoc===myStore:true)&&inR(r.date)&&(!rGen||r.generatorId===rGen)).sort((a,b)=>b.date.localeCompare(a.date));
  const rDists=(dieselDistributions||[]).filter(d=>(myStore?d.storeLoc===myStore:true)&&inR(d.date)).sort((a,b)=>b.date.localeCompare(a.date));
  const rTotalConsumed=rReadings.reduce((s,r)=>s+(r.usedL||0),0);
  const rTotalReceived=rDists.reduce((s,d)=>s+d.litres,0);
  const rTotalHrs=rReadings.reduce((s,r)=>s+(r.hoursRun||0),0);
  const exportCSV=(type)=>{
    let csv="";
    if(type==="readings"){csv="Date,Generator,Open Hrs,Close Hrs,Hours Run,Diesel Level (L),Added (L),Consumed (L),Rate (L/hr),NEPA Open,NEPA Close,Discrepancy\n";rReadings.forEach(r=>{const g=generators.find(x=>x.id===r.generatorId);csv+=`${r.date},${g?.name||r.generatorId},${r.genHoursOpening??""},${r.genHoursClosing??""},${r.hoursRun||""},${r.dieselLevelActual!=null?r.dieselLevelActual:""},${r.dieselAdded||""},${r.usedL||""},${r.rateL!=null?r.rateL.toFixed(2):""},${r.nepaMeterOpening??""},${r.nepaMeterClosing??""},${r.discrepancyFlag?"YES":"NO"}\n`;});}
    else{csv="Date,Litres,Supplier,Notes,Status\n";rDists.forEach(d=>{const p=paidFromP(d,dieselPurchases,dieselDistributions,dieselStock);csv+=`${d.date},${d.litres},${p?.supplier||""},${(d.notes||"").replace(/,/g," ")},${d.confirmed?"Confirmed":"Pending"}\n`;});}
    const blob=new Blob([csv],{type:"text/csv"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=`${myStore||"all"}_${type}_${rFrom}_to_${rTo}.csv`;a.click();URL.revokeObjectURL(url);
  };
  const exportPDF=(type)=>{
    let html="<html><head><title>"+((myStore||"All Stores")+" "+type+" Report")+"</title><style>body{font-family:sans-serif;padding:20px}table{width:100%;border-collapse:collapse;margin-top:12px}th,td{border:1px solid #ddd;padding:8px;font-size:12px;text-align:left}th{background:#f4f4f4;font-weight:700}h1{font-size:18px}h2{font-size:14px;color:#666}.summary{display:flex;gap:20px;margin:12px 0}.summary div{padding:10px;background:#f9f9f9;border-radius:8px;flex:1}.summary .val{font-size:18px;font-weight:700}</style></head><body>";
    html+="<h1>"+(myStore||"All Stores")+" \u2014 "+type.charAt(0).toUpperCase()+type.slice(1)+" Report</h1>";
    html+="<h2>"+rFrom+" to "+rTo+"</h2>";
    if(type==="readings"){
      html+="<div class=\"summary\"><div><div>Total Consumed</div><div class=\"val\">"+rTotalConsumed.toFixed(1)+" L</div></div><div><div>Total Hours</div><div class=\"val\">"+rTotalHrs.toFixed(1)+" h</div></div><div><div>Readings</div><div class=\"val\">"+rReadings.length+"</div></div></div>";
      html+="<table><thead><tr><th>Date</th><th>Generator</th><th>Hours Run</th><th>Diesel Level</th><th>Consumed</th><th>NEPA</th><th>Source</th><th>Flag</th></tr></thead><tbody>";
      rReadings.forEach(r=>{const g=generators.find(x=>x.id===r.generatorId);html+="<tr><td>"+r.date+"</td><td>"+(g?.name||r.generatorId)+"</td><td>"+(r.hoursRun?r.hoursRun.toFixed(1)+"h":"-")+"</td><td>"+(r.dieselLevelActual!=null?r.dieselLevelActual+"L":"-")+"</td><td>"+(r.usedL?r.usedL.toFixed(1)+"L":"-")+"</td><td>"+(r.nepaHours?r.nepaHours+"h":"-")+"</td><td>"+(r.genSource||"manual")+"</td><td>"+(r.discrepancyFlag?"YES":"-")+"</td></tr>";});
      html+="</tbody></table>";
    }else{
      html+="<div class=\"summary\"><div><div>Total Received</div><div class=\"val\">"+rTotalReceived.toFixed(1)+" L</div></div><div><div>Deliveries</div><div class=\"val\">"+rDists.length+"</div></div></div>";
      html+="<table><thead><tr><th>Date</th><th>Litres</th><th>Supplier</th><th>Notes</th><th>Status</th></tr></thead><tbody>";
      rDists.forEach(d=>{const p=paidFromP(d,dieselPurchases,dieselDistributions,dieselStock);html+="<tr><td>"+d.date+"</td><td>"+d.litres+" L</td><td>"+(p?.supplier||"\u2014")+"</td><td>"+(d.notes||"\u2014")+"</td><td>"+(d.confirmed?"Confirmed":"Pending")+"</td></tr>";});
      html+="</tbody></table>";
    }
    html+="</body></html>";
    const w=window.open("","_blank","width=800,height=600");w.document.write(html);w.document.close();setTimeout(()=>{w.print();},500);
  };

  // Reports sub-view
  if(showReports){return(<div>
    <button onClick={()=>setShowReports(false)} style={{display:"flex",alignItems:"center",gap:4,background:"none",border:"none",cursor:"pointer",color:P,fontSize:13,fontWeight:600,marginBottom:14}}><ChevronLeft size={16}/> Back to Dashboard</button>
    <div style={{marginBottom:16}}><h3 style={{fontSize:16,fontWeight:700,margin:"0 0 4px"}}>{myStore?myStore+" \u2014 ":""}Reports</h3><div style={{fontSize:12,color:"#8D8D8D"}}>Filter and export your store data</div></div>
    <div style={{display:"flex",gap:8,marginBottom:14,flexWrap:"wrap",alignItems:"center"}}>
      <Calendar size={14} color="#8D8D8D"/><input type="date" value={rFrom} onChange={e=>setRFrom(e.target.value)} style={{padding:"6px 10px",borderRadius:6,border:"1px solid #E0E0E0",fontSize:12}}/><span style={{fontSize:12,color:"#8D8D8D"}}>to</span><input type="date" value={rTo} onChange={e=>setRTo(e.target.value)} style={{padding:"6px 10px",borderRadius:6,border:"1px solid #E0E0E0",fontSize:12}}/>
      {rTab==="readings"&&rGenOpts.length>1&&<select value={rGen} onChange={e=>setRGen(e.target.value)} style={{padding:"6px 10px",borderRadius:6,border:"1px solid #E0E0E0",fontSize:12}}><option value="">All generators</option>{rGenOpts.map(g=>(<option key={g.id} value={g.id}>{g.name}</option>))}</select>}
    </div>
    <div style={{display:"flex",gap:6,marginBottom:14}}>{[{k:"readings",l:"Diesel Readings"},{k:"supply",l:"Diesel Supply"}].map(t=>(<button key={t.k} onClick={()=>setRTab(t.k)} style={{padding:"7px 18px",borderRadius:8,border:rTab===t.k?"1.5px solid "+P:"1.5px solid #E0E0E0",background:rTab===t.k?"#D0E2FF":"#fff",color:rTab===t.k?P:"#525252",fontSize:12,fontWeight:600,cursor:"pointer"}}>{t.l}</button>))}</div>
    <div style={{display:"grid",gridTemplateColumns:isMob()?"1fr 1fr":"repeat(3,1fr)",gap:12,marginBottom:16}}>
      {rTab==="readings"?<><Kpi icon={Fuel} label="Consumed" value={rTotalConsumed.toFixed(1)+" L"} sub={rReadings.length+" readings"}/><Kpi icon={Clock} label="Hours Run" value={rTotalHrs.toFixed(1)+" h"} sub="Total"/><Kpi icon={Gauge} label="Avg L/hr" value={rTotalHrs>0?(rTotalConsumed/rTotalHrs).toFixed(2):"-"} sub="Efficiency"/></>
      :<><Kpi icon={Send} label="Received" value={rTotalReceived.toFixed(1)+" L"} sub={rDists.length+" deliveries"}/><Kpi icon={Package} label="Net Stock Change" value={(rReadings.reduce((s,r)=>s+(r.dieselAdded||0),0)-rTotalConsumed).toFixed(1)+" L"} sub="Added − consumed in period"/></>}
    </div>
    <div style={{display:"flex",gap:8,marginBottom:16}}>
      <button onClick={()=>exportCSV(rTab)} style={{display:"flex",alignItems:"center",gap:5,padding:"8px 16px",borderRadius:8,border:"1.5px solid #24A148",background:"#E8F5E9",color:"#24A148",fontSize:12,fontWeight:600,cursor:"pointer"}}><FileDown size={14}/>Export CSV</button>
      <button onClick={()=>exportPDF(rTab)} style={{display:"flex",alignItems:"center",gap:5,padding:"8px 16px",borderRadius:8,border:"1.5px solid #DA1E28",background:"#FFF1F1",color:"#DA1E28",fontSize:12,fontWeight:600,cursor:"pointer"}}><FileDown size={14}/>Export PDF</button>
    </div>
    <div style={{background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",overflow:"auto"}}>
      {rTab==="readings"?(<>
        {rReadings.length===0?<div style={{padding:30,textAlign:"center",color:"#8D8D8D",fontSize:13}}>No readings in this period</div>
        :<table style={{width:"100%",borderCollapse:"collapse",minWidth:880}}><thead><tr style={{background:"#F4F4F4"}}>{["Date","Generator","Open Hrs","Close Hrs","Hours Run","Diesel Level (L)","Added (L)","Consumed (L)","Rate (L/hr)","NEPA Open","NEPA Close","Flag"].map(h=>(<th key={h} style={{...th,whiteSpace:"nowrap"}}>{h}</th>))}</tr></thead>
        <tbody>{rReadings.map(r=>{const g=generators.find(x=>x.id===r.generatorId);return(<tr key={r.id}><td style={{...tc,whiteSpace:"nowrap"}}>{r.date}</td><td style={{...tc,fontWeight:600}}>{g?.name||r.generatorId}</td><td style={tc}>{r.genHoursOpening!=null?r.genHoursOpening.toLocaleString():"-"}</td><td style={tc}>{r.genHoursClosing!=null?r.genHoursClosing.toLocaleString():"-"}</td><td style={{...tc,fontWeight:600}}>{r.hoursRun?r.hoursRun.toFixed(1):"-"}</td><td style={tc}>{r.dieselLevelActual!=null?r.dieselLevelActual.toLocaleString():"-"}</td><td style={tc}>{r.dieselAdded?r.dieselAdded.toLocaleString():"-"}</td><td style={tc}>{r.usedL!=null?r.usedL.toLocaleString():"-"}</td><td style={tc}>{r.rateL!=null?r.rateL.toFixed(2):"-"}</td><td style={tc}>{r.nepaMeterOpening!=null?r.nepaMeterOpening.toLocaleString():"-"}</td><td style={tc}>{r.nepaMeterClosing!=null?r.nepaMeterClosing.toLocaleString():"-"}</td><td style={tc}>{r.discrepancyFlag?<span style={{color:"#DA1E28",fontWeight:700}}>!</span>:"-"}</td></tr>);})}</tbody></table>}
      </>):(<>
        {rDists.length===0?<div style={{padding:30,textAlign:"center",color:"#8D8D8D",fontSize:13}}>No deliveries in this period</div>
        :<table style={{width:"100%",borderCollapse:"collapse"}}><thead><tr style={{background:"#F4F4F4"}}>{["Date","Litres","Supplier","Notes","Status"].map(h=>(<th key={h} style={th}>{h}</th>))}</tr></thead>
        <tbody>{rDists.map(d=>{const p=paidFromP(d,dieselPurchases,dieselDistributions,dieselStock);return(<tr key={d.id}><td style={tc}>{d.date}</td><td style={{...tc,fontWeight:700,color:P}}>{d.litres.toLocaleString()} L</td><td style={tc}>{p?.supplier||"\u2014"}</td><td style={tc}>{d.notes||"\u2014"}</td><td style={tc}><Badge label={d.confirmed?"Confirmed":"Pending"}/></td></tr>);})}</tbody></table>}
      </>)}
    </div>
  </div>);}

  // Recent deliveries the store hasn't accepted yet — surfaced as a top-of-page
  // alert so staff know diesel arrived (independent of the tab/date filter).
  // Scoped to the last 30 days so old un-accepted imports don't spam the banner.
  const acceptDelivery=async(d,tank)=>{
    if(d.isTransfer){try{await acceptStoreTransfer(d,user,setDieselTransfers,dieselReadings,setDieselReadings,generators,tank);}catch(e){alert("Error: "+e.message);}return;}
    try{
      const row=await db.updateDieselDistribution(d.id,{received_confirmed:true,received_date:new Date().toISOString().split("T")[0],received_by:user?.uid});
      setDieselDistributions(prev=>prev.map(x=>x.id===d.id?toDD(row):x));
      await applyAcceptToReading(d,dieselReadings,setDieselReadings,generators);
    }catch(e){alert("Error: "+e.message);}
  };
  const acceptAll=async(list)=>{for(const d of list){await acceptDelivery(d);}};
  const _pendCut=new Date(Date.now()-30*864e5).toISOString().split("T")[0];
  // diesel sent from another store waits for acceptance here too, next to deliveries
  const pendingTransfersIn=storeTransfersReady?(dieselTransfers||[]).filter(t=>(myStore?isIncoming(t,myStore):t.destType==="store")&&!t.confirmed&&t.date>=_pendCut).map(t=>({...t,isTransfer:true})):[];
  const pendingRecent=[...(dieselDistributions||[]).filter(d=>(myStore?d.storeLoc===myStore:true)&&!d.confirmed&&d.date>=_pendCut),...pendingTransfersIn].sort((a,b)=>b.date.localeCompare(a.date));
  // cooking gas the fleet manager sent and this store has not accepted yet (also on the Cooking Gas page)
  const pendingGas=(gasSupplyReady&&myStore)?(gasCylinders||[]).filter(c=>c.storeLoc===myStore&&c.received===false).sort((a,b)=>a.purchaseDate.localeCompare(b.purchaseDate)):[];
  const acceptGas=async(list)=>{setGasBusy(true);
    try{for(const c of list){const row=await db.updateGasCylinder(c.id,{received_confirmed:true,received_date:ngDate(Date.now()),received_by:user?.uid||null});if(setGasCylinders)setGasCylinders(prev=>prev.map(x=>x.id===c.id?toGAS(row):x));}}
    catch(e){alert("Error: "+(e.message||e));}setGasBusy(false);};

  return(<div>
    {pendingGas.length>0&&(
      <div style={{marginBottom:16,border:"1px solid #FFD8A8",borderRadius:12,background:"#FFF4EC",overflow:"hidden"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8,padding:"12px 16px",flexWrap:"wrap"}}>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <Flame size={18} color="#E8590C"/>
            <div>
              <div style={{fontSize:13,fontWeight:700,color:"#B4460C"}}>{pendingGas.length} cooking gas cylinder{pendingGas.length>1?"s":""} sent to you</div>
              <div style={{fontSize:11,color:"#525252"}}>Accept each one only when it has arrived. Then use "Fix a spare" on the Cooking Gas page when you start using it.</div>
            </div>
          </div>
          {!readOnly&&pendingGas.length>1&&<button disabled={gasBusy} onClick={()=>acceptGas(pendingGas)} style={{padding:"7px 14px",borderRadius:8,border:"none",background:"#E8590C",color:"#fff",fontSize:12,fontWeight:700,cursor:"pointer",whiteSpace:"nowrap"}}>Accept all</button>}
        </div>
        <div>{pendingGas.map(c=>(
          <div key={c.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8,padding:"9px 16px",borderTop:"1px solid #FFD8A8"}}>
            <div style={{minWidth:0}}>
              <div style={{fontSize:13,fontWeight:700,color:"#B4460C"}}>{c.kg.toLocaleString()} kg cylinder <span style={{fontWeight:500,color:"#8D8D8D",fontSize:11}}>{"\u00b7 sent "+fmtDayLabel(c.purchaseDate)}</span></div>
              {c.notes?<div style={{fontSize:10,color:"#8D8D8D",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{c.notes}</div>:null}
            </div>
            {!readOnly&&<button disabled={gasBusy} onClick={()=>acceptGas([c])} style={{padding:"6px 14px",borderRadius:7,border:"none",background:"#24A148",color:"#fff",fontSize:11,fontWeight:700,cursor:"pointer",whiteSpace:"nowrap"}}>{gasBusy?"Saving...":"Accept"}</button>}
          </div>))}
        </div>
      </div>
    )}
    {pendingRecent.length>0&&(
      <div style={{marginBottom:16,border:"1px solid #A6C8FF",borderRadius:12,background:"#EDF5FF",overflow:"hidden"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8,padding:"12px 16px",flexWrap:"wrap"}}>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <Send size={18} color={P}/>
            <div>
              <div style={{fontSize:13,fontWeight:700,color:"#0043CE"}}>{pendingRecent.length} diesel deliver{pendingRecent.length>1?"ies":"y"} to confirm</div>
              <div style={{fontSize:11,color:"#525252"}}>{pendingRecent.reduce((s,d)=>s+(d.litres||0),0).toLocaleString()} L delivered to your store — tap Accept to add it to that day's reading.</div>
            </div>
          </div>
          {!readOnly&&pendingRecent.length>1&&<button onClick={()=>acceptAll(pendingRecent)} style={{padding:"7px 14px",borderRadius:8,border:"none",background:P,color:"#fff",fontSize:12,fontWeight:700,cursor:"pointer",whiteSpace:"nowrap"}}>Accept all</button>}
        </div>
        <div>{pendingRecent.slice(0,6).map(d=>{const p=paidFromP(d,dieselPurchases,dieselDistributions,dieselStock);return(
          <div key={d.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8,padding:"9px 16px",borderTop:"1px solid #D0E2FF"}}>
            <div style={{minWidth:0}}>
              <div style={{fontSize:13,fontWeight:700,color:P}}>{d.litres.toLocaleString()} L <span style={{fontWeight:500,color:"#8D8D8D",fontSize:11}}>· {d.date}</span></div>
              <div style={{fontSize:10,color:"#8D8D8D",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{d.isTransfer?"From "+d.storeLoc+" (moved between stores)":p?p.supplier:"Admin delivery"}{d.notes?" \u2014 "+d.notes:""}</div>
            </div>
            {readOnly?null:d.isTransfer?<AcceptTransferButton t={d} tanks={activeTanks(d.destStore,generators,dieselReadings)} onAccept={(tt,tank)=>acceptDelivery(tt,tank)}/>
              :<button onClick={()=>acceptDelivery(d)} style={{padding:"6px 14px",borderRadius:7,border:"none",background:"#24A148",color:"#fff",fontSize:11,fontWeight:700,cursor:"pointer",whiteSpace:"nowrap"}}>Accept</button>}
          </div>);})}
          {pendingRecent.length>6&&<div style={{padding:"8px 16px",borderTop:"1px solid #D0E2FF",fontSize:11,color:"#525252"}}>+{pendingRecent.length-6} more in the Supply tab below</div>}
        </div>
      </div>
    )}
    <div style={{marginBottom:16}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:8}}>
        <div><h3 style={{fontSize:18,fontWeight:700,margin:"0 0 4px"}}>{myStore?myStore+" \u2014 ":""}Dashboard</h3><div style={{fontSize:12,color:"#8D8D8D"}}>Supply, consumption & history</div></div>
        <button onClick={()=>setShowReports(true)} style={{display:"flex",alignItems:"center",gap:5,padding:"8px 16px",borderRadius:8,border:"1.5px solid "+P,background:"#D0E2FF",color:P,fontSize:12,fontWeight:600,cursor:"pointer"}}><FileDown size={14}/>Reports & Export</button>
      </div>
    </div>
    {/* Date filter bar */}
    <div style={{display:"flex",gap:6,marginBottom:14,flexWrap:"wrap",alignItems:"center"}}>
      {[{k:"7d",l:"7 Days"},{k:"30d",l:"30 Days"},{k:"month",l:"This Month"},{k:"prev",l:"Last Month"},{k:"year",l:"This Year"},{k:"prevyear",l:"Last Year"}].map(q=>(<button key={q.k} onClick={()=>applyQuick(q.k)} style={{padding:"6px 14px",borderRadius:7,border:quickFilter===q.k?"1.5px solid "+P:"1.5px solid #E0E0E0",background:quickFilter===q.k?"#D0E2FF":"#fff",color:quickFilter===q.k?P:"#525252",fontSize:11,fontWeight:600,cursor:"pointer"}}>{q.l}</button>))}
      <div style={{display:"flex",alignItems:"center",gap:4,marginLeft:4}}><Calendar size={13} color="#8D8D8D"/><input type="date" value={dFrom} onChange={e=>{setDFrom(e.target.value);setQuickFilter("");}} style={{padding:"5px 8px",borderRadius:6,border:"1px solid #E0E0E0",fontSize:11}}/><span style={{fontSize:11,color:"#8D8D8D"}}>to</span><input type="date" value={dTo} onChange={e=>{setDTo(e.target.value);setQuickFilter("");}} style={{padding:"5px 8px",borderRadius:6,border:"1px solid #E0E0E0",fontSize:11}}/></div>
    </div>
    {/* Tab switcher */}
    <div style={{display:"flex",gap:6,marginBottom:16}}>{[{k:"supply",l:"Supply"},{k:"history",l:"History"},{k:"generators",l:"Generators"}].map(t=>(<button key={t.k} onClick={()=>setDashTab(t.k)} style={{padding:"7px 18px",borderRadius:8,border:dashTab===t.k?"1.5px solid "+P:"1.5px solid #E0E0E0",background:dashTab===t.k?"#D0E2FF":"#fff",color:dashTab===t.k?P:"#525252",fontSize:12,fontWeight:600,cursor:"pointer"}}>{t.l}</button>))}</div>
    {/* KPI Cards */}
    <div style={{display:"grid",gridTemplateColumns:isMob()?"1fr 1fr":"repeat(4,1fr)",gap:12,marginBottom:18}}>
      <Kpi icon={Send} label="Received" value={totalReceived.toLocaleString()+" L"} sub={myDists.length+" deliveries"}/>
      <Kpi icon={Fuel} label="Consumed" value={totalConsumed.toLocaleString()+" L"} sub={myReadings.length+" readings"}/>
      <Kpi icon={Clock} label="Hours Run" value={totalHoursRun.toFixed(1)+" h"} sub={genBreakdown.length+" generators"}/>
      <Kpi icon={Package} label="Diesel in Tank" value={tankTotal.toLocaleString()+" L"} sub={tankAsOf?"Latest reading "+tankAsOf:"No level recorded yet"}/>
    </div>
    {/* Daily consumption chart */}
    {chartData.length>1&&<div style={{background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",padding:18,marginBottom:16}}>
      <h4 style={{fontSize:14,fontWeight:700,margin:"0 0 12px",display:"flex",alignItems:"center",gap:6}}><BarChart3 size={16} color={P}/>Daily Consumption</h4>
      <ResponsiveContainer width="100%" height={200}><BarChart data={chartData}><CartesianGrid strokeDasharray="3 3" stroke="#F4F4F4"/><XAxis dataKey="date" tick={{fontSize:10}} stroke="#8D8D8D"/><YAxis tick={{fontSize:10}} stroke="#8D8D8D"/><Tooltip contentStyle={{borderRadius:8,fontSize:12}}/><Bar dataKey="consumed" name="Litres" fill={P} radius={[4,4,0,0]}/></BarChart></ResponsiveContainer>
    </div>}
    {/* Supply Tab */}
    {dashTab==="supply"&&(<div style={{background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",overflow:"hidden"}}>
      <div style={{padding:"16px 20px",borderBottom:"1px solid #E8ECF1"}}><h4 style={{fontSize:14,fontWeight:700,margin:0}}>Diesel Received</h4></div>
      {myDists.length===0?<div style={{padding:30,textAlign:"center",color:"#8D8D8D",fontSize:13}}>No deliveries in this period</div>
      :<table style={{width:"100%",borderCollapse:"collapse"}}><thead><tr style={{background:"#F4F4F4"}}>{["Date","Litres","Source","Notes","Status",""].map(h=>(<th key={h} style={th}>{h}</th>))}</tr></thead><tbody>{myDists.map(d=>{const p=paidFromP(d,dieselPurchases,dieselDistributions,dieselStock);return(<tr key={d.id}><td style={tc}>{d.date}</td><td style={{...tc,fontWeight:700,color:P}}>{d.litres.toLocaleString()} L</td><td style={tc}>{p?p.supplier:"\u2014"}</td><td style={tc}>{d.notes||"\u2014"}</td><td style={tc}><Badge label={d.confirmed?"Confirmed":"Pending"}/></td><td style={tc}>{!d.confirmed&&!readOnly&&<button onClick={()=>acceptDelivery(d)} style={{padding:"5px 12px",borderRadius:6,border:"none",background:"#24A148",color:"#fff",fontSize:11,fontWeight:600,cursor:"pointer"}}>Accept Delivery</button>}</td></tr>);})}</tbody></table>}
    </div>)}
    {/* History Tab */}
    {dashTab==="history"&&(<div style={{background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",overflow:"hidden"}}>
      <div style={{padding:"16px 20px",borderBottom:"1px solid #E8ECF1"}}><h4 style={{fontSize:14,fontWeight:700,margin:0}}>Reading History</h4></div>
      {myReadings.length===0?<div style={{padding:30,textAlign:"center",color:"#8D8D8D",fontSize:13}}>No readings in this period</div>
      :<table style={{width:"100%",borderCollapse:"collapse"}}><thead><tr style={{background:"#F4F4F4"}}>{["Date","Generator","Hours Run","Diesel Level","Consumed","NEPA","Source","Flag"].map(h=>(<th key={h} style={th}>{h}</th>))}</tr></thead>
      <tbody>{myReadings.sort((a,b)=>b.date.localeCompare(a.date)).map(r=>{const g=generators.find(x=>x.id===r.generatorId);return(<tr key={r.id}><td style={tc}>{r.date}</td><td style={{...tc,fontWeight:600}}>{g?.name||r.generatorId}</td><td style={tc}>{r.hoursRun?r.hoursRun.toFixed(1)+"h":"-"}</td><td style={tc}>{r.dieselLevelActual!=null?r.dieselLevelActual+"L":"-"}</td><td style={tc}>{r.usedL?r.usedL.toFixed(1)+"L":"-"}</td><td style={tc}>{r.nepaHours?r.nepaHours+"h":"-"}</td><td style={tc}><span style={{fontSize:11,padding:"2px 8px",borderRadius:4,background:r.genSource==="photo"?"#D0E2FF":"#F4F4F4",color:r.genSource==="photo"?P:"#525252",fontWeight:600}}>{r.genSource==="photo"?"Photo":"Manual"}</span></td><td style={tc}>{r.discrepancyFlag?<span style={{color:"#DA1E28",fontWeight:700}}>!</span>:"-"}</td></tr>);})}</tbody></table>}
    </div>)}
    {/* Generators Tab */}
    {dashTab==="generators"&&(<div style={{background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",overflow:"hidden"}}>
      <div style={{padding:"16px 20px",borderBottom:"1px solid #E8ECF1"}}><h4 style={{fontSize:14,fontWeight:700,margin:0}}>Per-Generator Breakdown</h4></div>
      {genBreakdown.length===0?<div style={{padding:30,textAlign:"center",color:"#8D8D8D",fontSize:13}}>No generator data in this period</div>
      :<table style={{width:"100%",borderCollapse:"collapse"}}><thead><tr style={{background:"#F4F4F4"}}>{["Generator","Hours Run","Consumed (L)","Avg L/hr","Readings"].map(h=>(<th key={h} style={th}>{h}</th>))}</tr></thead>
      <tbody>{genBreakdown.map(g=>(<tr key={g.id}><td style={{...tc,fontWeight:600}}>{g.name}</td><td style={tc}>{g.hrs.toFixed(1)} h</td><td style={{...tc,fontWeight:600,color:P}}>{g.consumed.toFixed(1)} L</td><td style={tc}>{g.rate.toFixed(2)} L/hr</td><td style={tc}>{g.readings}</td></tr>))}</tbody></table>}
    </div>)}
  </div>);
}

// ============================================
// IMPREST - weekly petty cash for the fleet office
// (20261027_imprest.sql, _imprest_owed.sql, _imprest_cash.sql, 20261102_imprest_requests.sql)
// ============================================
// How a week runs (Makinde, 2026-10-27 and 2026-11-02): the fleet office (Fleet Manager
// or Super Admin) REQUESTS the week's cash, and any extra. Every request is approved step
// by step like a voucher (imprest_config: Audit -> Senior Manager; the Super Admin can act
// at any step), and only then does HQ Accounts give the money and post it -- exactly the
// approved amount. HQ Accounts approves nothing. The fleet office logs each expense as a
// line on the week's ONE shared voucher as it happens, and the page counts down what is
// left. At the end of the week the voucher is submitted and approved the same way.
// Approvers may lower a line or a request (with a reason) or send it back. The FINAL
// approval of the voucher fixes the week in the database:
//   opening (last approved week's closing) + cash collected
//   - approved spending = closing, carried into the next week.
// A negative closing (overspent) is owed to the fleet office and comes into the next
// week as a NEGATIVE balance brought forward (20261106_imprest_overspend_bf.sql,
// Makinde 2026-11-06): 26 Oct closed at -4,200, so 2 Nov is -4,200 + 30,000 - 25,800 = 0.
// Until that migration it went on the next voucher as a locked 'owed' line, which
// counted the same 4,200 as spending twice (64,200 "spent" in two weeks for 60,000);
// `carry` (imprest_config.overspend_carried exists) switches the page over. A week can
// only be submitted once the week before it is approved; a week's cash is fixed once
// its voucher is approved. The database enforces all of it (fp_guard_imprest,
// fp_guard_imprest_cash); the page mirrors the rules so people see why.
const IMP_CATS=["Transport","Repairs & parts","Tyres & vulcanizer","Police & levies","Cards & airtime","Drivers' meal","Others"];
const IMP_APPROVER_ROLES=["Audit","HQ Accounts","Senior Manager"];   // the imprest roles; read-only elsewhere in FleetPro
const IMP_STEP_ROLES=["Audit","Senior Manager","Super Admin"];   // who can be a step in the approval order -- HQ Accounts only gives the cash
const IMP_DEFAULT_CHAIN=["Audit","Senior Manager"];
const isImpOffice=u=>u?.role==="Super Admin"||u?.role==="Fleet Manager";
const impCanSee=u=>isImpOffice(u)||IMP_APPROVER_ROLES.includes(u?.role);
const impCashRole=u=>u?.role==="Super Admin"||u?.role==="HQ Accounts";   // who gives and posts the cash (against an approved request)
const impMonday=d=>{const t=new Date(d+"T12:00:00Z");return new Date(t.getTime()-((t.getUTCDay()+6)%7)*864e5).toISOString().slice(0,10);};
const impAddDays=(d,n)=>new Date(new Date(d+"T12:00:00Z").getTime()+n*864e5).toISOString().slice(0,10);
const impId=()=>Math.random().toString(36).slice(2,10);
const impAmt=l=>(Number(l.qty)||0)*(Number(l.unitPrice)||0);
const impAllowed=l=>l.allowed!=null&&l.allowed!==""?(Number(l.allowed)||0):impAmt(l);
const impSum=(lines,f)=>(lines||[]).reduce((a,l)=>a+f(l),0);
const impMyTurn=(v,role)=>v.status==="in_approval"&&(role==="Super Admin"||v.chain[v.step]===role);
const impName=v=>(v.kind==="weekly"?"Week of ":"Mid-week: "+(v.title||"request")+", week of ")+fmtDayLabel(v.weekStart).replace(/^\S+ /,"");
// what a voucher's lines come to: as written while it is being prepared, after any cuts once submitted.
// With `carry` an old 'owed' line is not spending (last week's overspend is in the brought forward).
const impUsed=(v,carry)=>v?impSum(carry?(v.lines||[]).filter(l=>l.type!=="owed"):v.lines,v.status==="draft"||v.status==="returned"?impAmt:impAllowed):0;
// The week-by-week cash book. An approved week uses the figures the DATABASE fixed;
// any other week is estimated the same way from the week before it.
const impLedger=(vouchers,cash,carry)=>{const wv=(vouchers||[]).filter(v=>v.kind==="weekly");
  const weeks=[...new Set([...wv.map(v=>v.weekStart),...(cash||[]).map(c=>c.weekStart)])].sort();
  const out={};let prev=0,prevWeek=null;
  for(const w of weeks){const v=wv.find(x=>x.weekStart===w)||null;const cs=(cash||[]).filter(c=>c.weekStart===w).sort((a,b)=>a.date.localeCompare(b.date));
    const collected=impSum(cs,c=>Number(c.amount)||0);
    if(v&&v.status==="approved"&&v.closingBalance!=null)out[w]=carry
      ?{week:w,prevWeek,opening:(v.balanceBf||0)-(v.overspentBf||0),owedIn:v.overspentBf||0,collected:v.collectedTotal??collected,used:(v.approvedTotal||0)-impSum((v.lines||[]).filter(l=>l.type==="owed"),impAllowed),left:v.closingBalance,fixed:true,voucher:v,cash:cs}
      :{week:w,prevWeek,opening:v.balanceBf||0,owedIn:v.overspentBf||0,collected:v.collectedTotal??collected,used:v.approvedTotal||0,left:v.closingBalance,fixed:true,voucher:v,cash:cs};
    else{const opening=carry?prev:Math.max(0,prev);const used=impUsed(v,carry);out[w]={week:w,prevWeek,opening,owedIn:Math.max(0,-prev),collected,used,left:opening+collected-used,fixed:false,voucher:v,cash:cs};}
    prev=out[w].left;prevWeek=w;}
  return out;};
// the week before `week` in the cash book (its closing is this week's opening)
const impPrev=(L,week)=>{const k=Object.keys(L).filter(w=>w<week).sort().pop();return k?L[k]:null;};
// Before 20261106: last week OVERSPENT -> one locked 'owed' line on the next weekly voucher
// for exactly that amount (the database checked it). With `carry` it is never added and an
// old one is taken off: the overspend is in the (negative) balance brought forward.
const IMP_OWED_DESC="OWED TO THE FLEET OFFICE FROM LAST WEEK";
const impSyncOwed=(lines,vouchers,cash,week,carry)=>{const rest=(lines||[]).filter(l=>l.type!=="owed");if(carry)return rest;
  const p=impPrev(impLedger(vouchers,cash),week);const owed=p?Math.max(0,-p.left):0;if(!owed)return rest;const old=(lines||[]).find(l=>l.type==="owed")||{};
  return[...rest,{...old,id:old.id||impId(),desc:IMP_OWED_DESC,name:"Fleet office",date:week,category:"Owed from last week",vehicleId:"",type:"owed",qty:1,unitPrice:owed}];};
const impStatus=v=>v.status==="draft"?["Being filled in","#525252","#F4F4F4"]:v.status==="returned"?["Sent back","#DA1E28","#FFF1F1"]:v.status==="in_approval"?["With "+(v.chain[v.step]||"approvers"),"#B45309","#FFF8E1"]:["Approved","#24A148","#DEFBE6"];
const toIV=r=>({id:r.id,kind:r.kind,weekStart:r.week_start,title:r.title||"",status:r.status,chain:Array.isArray(r.chain)?r.chain:[],step:Number(r.step)||0,
  lines:Array.isArray(r.lines)?r.lines:[],history:Array.isArray(r.history)?r.history:[],requestedTotal:Number(r.requested_total)||0,
  approvedTotal:r.approved_total!=null?Number(r.approved_total):null,balanceBf:r.balance_bf!=null?Number(r.balance_bf):null,overspentBf:r.overspent_bf!=null?Number(r.overspent_bf):null,
  collectedTotal:r.collected_total!=null?Number(r.collected_total):null,closingBalance:r.closing_balance!=null?Number(r.closing_balance):null,
  submittedAt:r.submitted_at||null,approvedAt:r.approved_at||null,createdAt:r.created_at,updatedAt:r.updated_at,zoho:r.zoho});
const toIC=r=>({id:r.id,weekStart:r.week_start,date:r.date,amount:Number(r.amount)||0,kind:r.kind||"weekly",note:r.note||"",recordedBy:r.recorded_by||null,createdAt:r.created_at,requestId:r.request_id||null,zoho:r.zoho});
const toIR=r=>({id:r.id,weekStart:r.week_start,kind:r.kind||"weekly",amount:Number(r.amount)||0,reason:r.reason||"",status:r.status,chain:Array.isArray(r.chain)?r.chain:[],step:Number(r.step)||0,
  allowed:r.allowed!=null?Number(r.allowed):null,cutNote:r.cut_note||"",approvedAmount:r.approved_amount!=null?Number(r.approved_amount):null,history:Array.isArray(r.history)?r.history:[],
  requestedBy:r.requested_by||null,createdAt:r.created_at,submittedAt:r.submitted_at||null,approvedAt:r.approved_at||null,approvedBy:r.approved_by||null,updatedAt:r.updated_at});
// a cash request is "given" once HQ Accounts has posted the cash against it; it can be
// given only once approved and while its week is still open
const impReqGiven=(rq,cash)=>(cash||[]).find(c=>c.requestId===rq.id)||null;
const impCanGive=(rq,vouchers,cash)=>rq.status==="approved"&&!impReqGiven(rq,cash)&&!(vouchers||[]).some(v=>v.kind==="weekly"&&v.status==="approved"&&v.weekStart===rq.weekStart);
const impReqWhat=rq=>rq.kind==="extra"?"Extra money":"The week's money";
// Zoho Books: the Super Admin / HQ Accounts send the journals through api/imprest-zoho.js, which
// checks who is asking, reads the amounts from the database itself and keeps the journal ids
// (Journal 1 per cash given: Dr Petty cash imprest admin / Cr Operational imprest; Journal 2 per
// approved week: Dr each line's expense account / Cr Petty cash imprest admin).
async function impZohoCall(method,body,query){const{data:{session}}=await supabase.auth.getSession();
  const r=await fetch("/api/imprest-zoho"+(query||""),{method,headers:{"Content-Type":"application/json",Authorization:"Bearer "+(session?.access_token||"")},body:body?JSON.stringify(body):undefined});
  let j=null;try{j=await r.json();}catch(e){}
  if(!r.ok||!j||!j.ok)throw new Error((j&&j.error)||(r.status===404?"The Zoho service only runs on the live site.":"Zoho posting failed (error "+r.status+")."));
  return j;}
const impZohoPoster=u=>u?.role==="Super Admin"||u?.role==="HQ Accounts";
const impZohoTxt=z=>z?(z.manual?"Entered by hand"+(z.number?" ("+z.number+")":""):"Journal "+(z.number||"")):"";
const impReqStatus=(rq,cash)=>{const g=impReqGiven(rq,cash);return g?["Cash given "+fmtDayLabel(g.date).replace(/^\S+ /,""),"#24A148","#DEFBE6"]:rq.status==="approved"?["Approved - HQ Accounts to give it","#0043CE","#D0E2FF"]:rq.status==="returned"?["Sent back","#DA1E28","#FFF1F1"]:["With "+(rq.chain[rq.step]||"approvers"),"#B45309","#FFF8E1"];};

function ImprestPage({user,users,vouchers,setVouchers,cash,setCash,cashReady,requests,setRequests,requestsReady,chain,vehicles,drivers,docReady,ready,carry}){
  const role=user?.role;const office=isImpOffice(user);const isSA=role==="Super Admin";const canCash=impCashRole(user)&&cashReady;
  // once cash requests are switched on, cash is given against an approved request; only the Super Admin can still record it without one
  const canRecordFree=canCash&&(!requestsReady||isSA);
  const todayStr=ngDate(Date.now());const thisWeek=impMonday(todayStr);
  const [view,setView]=useState(()=>IMP_APPROVER_ROLES.includes(role)?"waiting":"week");
  const [week,setWeek]=useState(thisWeek);
  const [openId,setOpenId]=useState(null);
  const [ed,setEd]=useState(null);   // working copy of the open voucher: {lines, title}
  const [note,setNote]=useState("");
  const [busy,setBusy]=useState(false);const [msg,setMsg]=useState("");
  const [modal,setModal]=useState(null);
  const [from,setFrom]=useState(()=>impAddDays(thisWeek,-7*11));const [to,setTo]=useState(thisWeek);
  const all=vouchers||[];const allCash=cash||[];const allReq=requests||[];
  const L=useMemo(()=>impLedger(all,allCash,carry),[all,allCash,carry]);
  const open=all.find(v=>v.id===openId)||null;
  useEffect(()=>{setNote("");setMsg("");},[openId]);
  // reload the working copy whenever the saved voucher changes (keeps any message on screen)
  useEffect(()=>{setEd(open?{lines:(open.kind==="weekly"&&(open.status==="draft"||open.status==="returned")&&office?impSyncOwed(open.lines,all,allCash,open.weekStart,carry):open.lines).map(l=>({...l})),title:open.title}:null);},[openId,open?.updatedAt]);   // eslint-disable-line
  // Zoho Books (Super Admin / HQ Accounts send the journals; api/imprest-zoho.js)
  const zPoster=impZohoPoster(user);
  const [zcfg,setZcfg]=useState(null);
  useEffect(()=>{if(!zPoster)return;let live=true;impZohoCall("GET").then(j=>{if(live)setZcfg(j);}).catch(e=>{if(live)setZcfg({error:e.message});});return()=>{live=false;};},[zPoster]);
  const card={background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",padding:isMob()?14:18,marginBottom:14};
  const btn=(bg,fg,border)=>({padding:"8px 14px",borderRadius:9,border:border||"none",background:bg,color:fg||"#fff",fontSize:12,fontWeight:600,cursor:busy?"wait":"pointer",opacity:busy?0.7:1});
  const pill=(t,c,bg)=><span style={{fontSize:11,fontWeight:700,padding:"2px 8px",borderRadius:10,background:bg,color:c,whiteSpace:"nowrap"}}>{t}</span>;
  const statusPill=v=>{const [t,c,bg]=impStatus(v);return pill(t,c,bg);};
  const vehName=id=>{const v=(vehicles||[]).find(x=>x.id===id);return v?v.name+(v.plate&&v.plate!==v.name?" ("+v.plate+")":""):"";};
  const userName=id=>(users||[]).find(u=>u.id===id||u.uid===id)?.name||"";
  const dayTxt=d=>fmtDayLabel(d).replace(/^\S+ /,"");
  const whenTxt=iso=>iso?fmtDayLabel(ngDate(iso))+" "+fmtClock(iso):"";
  const weekTxt=w=>fmtDayLabel(w)+" – "+fmtDayLabel(impAddDays(w,6));
  const leftTxt=n=>n>=0?fmt(n):"over by "+fmt(-n);
  const bfTxt=n=>n<0?"-"+fmt(-n):fmt(n);   // brought forward: negative = last week was overspent

  // ---- saving
  const local=row=>{const v=toIV(row);setVouchers(prev=>prev.some(x=>x.id===v.id)?prev.map(x=>x.id===v.id?v:x):[v,...prev]);return v;};
  const run=async fn=>{setBusy(true);setMsg("");try{await fn();}catch(e){setMsg(e.message||String(e));}setBusy(false);};
  // re-read first: if someone else acted on it meanwhile, show the new state instead of overwriting it
  const fresh=async v=>{const r=await db.getImprestVoucher(v.id);if(!r)throw new Error("This voucher no longer exists.");
    if(r.updated_at!==v.updatedAt){local(r);throw new Error("Someone else changed this voucher a moment ago. It has been refreshed - check it and try again.");}return toIV(r);};
  const hist=(v,action,text)=>[...v.history,{at:new Date().toISOString(),by:user?.name||user?.email||"?",role,action,note:text||""}];
  const blank=()=>({id:impId(),desc:"",name:"",date:"",category:"Transport",vehicleId:"",type:"oneoff",qty:1,unitPrice:""});
  const clean=lines=>lines.map(l=>({...l,desc:String(l.desc||"").trim().toUpperCase(),name:String(l.name||"").trim(),date:l.date||"",qty:Number(l.qty)||0,unitPrice:Number(l.unitPrice)||0}));
  const pendingBefore=w=>all.filter(x=>x.kind==="weekly"&&x.status!=="approved"&&x.weekStart<w).sort((a,b)=>a.weekStart.localeCompare(b.weekStart));

  const createWeekly=()=>run(async()=>{const lines=impSyncOwed([blank()],all,allCash,week,carry);
    const v=local(await db.addImprestVoucher({kind:"weekly",week_start:week,lines,requested_total:impSum(lines,impAmt)}));setOpenId(v.id);});
  const saveDraft=()=>run(async()=>{await fresh(open);const lines=impSyncOwed(clean(ed.lines),all,allCash,open.weekStart,carry);
    local(await db.updateImprestVoucher(open.id,{lines,title:ed.title,requested_total:impSum(lines,impAmt)}));});
  const submit=()=>run(async()=>{const lines=impSyncOwed(clean(ed.lines),all,allCash,open.weekStart,carry);
    if(!lines.length)throw new Error("Add at least one line.");
    const bad=lines.find(l=>!l.desc||!(impAmt(l)>0));if(bad)throw new Error("Every line needs a description, a quantity and a unit price.");
    const noND=lines.filter(l=>!l.name||!l.date);if(noND.length)throw new Error("Every line needs a name and a date: "+noND.map(l=>l.desc).join(", ")+".");
    const wkEnd=impAddDays(open.weekStart,6);const outWk=lines.filter(l=>l.date<open.weekStart||l.date>wkEnd);
    if(outWk.length)throw new Error("Dates must be in this voucher's week ("+dayTxt(open.weekStart)+" - "+dayTxt(wkEnd)+"): "+outWk.map(l=>l.desc).join(", ")+".");
    const pend=pendingBefore(open.weekStart);if(pend.length)throw new Error("The voucher for the "+impName(pend[0]).toLowerCase()+" has to be approved first - this week starts from what that week leaves.");
    const e=L[open.weekStart]||{opening:0,collected:0};const spent=impSum(lines,impAmt);const owedAmt=impSum(lines.filter(l=>l.type==="owed"),impAmt);const left=e.opening+e.collected-spent;
    if(!confirm("Submit this week for approval?\n\nBrought forward: "+bfTxt(e.opening)+(e.opening<0?" (last week was overspent - owed to the fleet office)":"")+"\nCash collected this week: "+fmt(e.collected)+"\nSpent: "+fmt(spent)+(owedAmt?" (includes "+fmt(owedAmt)+" owed to the fleet office from last week)":"")+"\nLeft: "+leftTxt(left)+"\n\nIt goes to "+(chain&&chain.length?chain:IMP_DEFAULT_CHAIN).join(" → ")+"."))return;
    const r=await fresh(open);
    local(await db.updateImprestVoucher(open.id,{lines,title:ed.title,requested_total:spent,status:"in_approval",history:hist(r,open.status==="returned"?"Resubmitted":"Submitted")}));});
  const approve=()=>run(async()=>{
    const over=ed.lines.find(l=>impAllowed(l)>impAmt(l));if(over)throw new Error("You can lower an amount but not raise it above what was spent ("+over.desc+").");
    const why=ed.lines.filter(l=>impAllowed(l)<impAmt(l)&&!String(l.cutNote||"").trim());if(why.length)throw new Error("Give a reason for each amount you lowered: "+why.map(l=>l.desc).join(", ")+".");
    const lines=ed.lines.map(l=>{const o={...l};delete o.allowed;delete o.cutNote;const a=impAllowed(l);if(a<impAmt(l)){o.allowed=a;o.cutNote=String(l.cutNote).trim();}return o;});
    const last=open.step>=open.chain.length-1;
    if(last){const tot=impSum(lines,impAllowed);const e=L[open.weekStart]||{opening:0,collected:0};
      if(!confirm("Final approval.\n\nBrought forward: "+bfTxt(e.opening)+(e.opening<0?" (last week was overspent)":"")+"\nCash collected: "+fmt(e.collected)+"\nApproved spending: "+fmt(tot)+"\nLeft (carried into next week): "+leftTxt(e.opening+e.collected-tot)+(e.opening+e.collected-tot<0?(carry?"\n(the amount over is owed to the fleet office - it comes into next week as a negative balance brought forward)":"\n(the amount over is owed to the fleet office - it goes on next week's voucher for approval)"):"")+impUnsettledTxt(open.weekStart)+"\n\nAfter this the week is fixed."))return;}
    const r=await fresh(open);
    local(await db.updateImprestVoucher(open.id,{lines,history:hist(r,last?"Approved - final":"Approved",note.trim()),...(last?{status:"approved"}:{step:open.step+1})}));setNote("");});
  const sendBack=()=>run(async()=>{if(!note.trim())throw new Error("Say why you are sending it back (in the comment box).");
    const r=await fresh(open);
    local(await db.updateImprestVoucher(open.id,{status:"returned",history:hist(r,"Sent back",note.trim())}));setNote("");});
  const saveReceipts=()=>run(async()=>{const r=await fresh(open);const lines=r.lines.map(l=>{const e=ed.lines.find(x=>x.id===l.id);const o={...l};if(e&&e.receipt)o.receipt=e.receipt;else delete o.receipt;return o;});
    local(await db.updateImprestVoucher(open.id,{lines}));});
  const del=()=>run(async()=>{if(!confirm("Delete this voucher and all its lines?"))return;
    await db.deleteImprestVoucher(open.id);setVouchers(prev=>prev.filter(x=>x.id!==open.id));setOpenId(null);});
  // cash collected (Super Admin / HQ Accounts)
  const saveCash=m=>run(async()=>{const amount=Number(m.amount);if(!(amount>0))throw new Error("Enter the amount collected.");if(!m.date)throw new Error("Enter the date it was collected.");
    const row=toIC(await db.addImprestCash({week_start:m.week,date:m.date,amount,kind:m.kind,note:m.note.trim()||null}));setCash(prev=>[...prev,row]);setModal(null);});
  const delCash=c=>run(async()=>{if(!confirm("Remove "+fmt(c.amount)+" collected on "+dayTxt(c.date)+"?"+(c.requestId?"\n\nThe cash request goes back to 'approved - HQ Accounts to give it'.":"")))return;await db.deleteImprestCash(c.id);setCash(prev=>prev.filter(x=>x.id!==c.id));});
  // cash requests: the fleet office asks; the approvers approve, lower (with a reason) or send back; HQ Accounts gives and posts it
  const localReq=row=>{const r=toIR(row);setRequests(prev=>prev.some(x=>x.id===r.id)?prev.map(x=>x.id===r.id?r:x):[r,...prev]);return r;};
  const freshReq=async rq=>{const r=await db.getImprestRequest(rq.id);if(!r)throw new Error("This cash request no longer exists.");
    if(r.updated_at!==rq.updatedAt){localReq(r);throw new Error("Someone else changed this cash request a moment ago. It has been refreshed - check it and try again.");}return toIR(r);};
  const saveReq=m=>run(async()=>{const amount=Number(m.amount);if(!(amount>0))throw new Error("Enter the amount you need.");if(!String(m.reason||"").trim())throw new Error("Say what the cash is for.");
    if(m.id){const r=await freshReq(allReq.find(x=>x.id===m.id));localReq(await db.updateImprestRequest(m.id,{kind:m.kind,amount,reason:m.reason.trim(),status:"in_approval",history:hist(r,"Sent again")}));}
    else localReq(await db.addImprestRequest({week_start:m.week,kind:m.kind,amount,reason:m.reason.trim(),history:[{at:new Date().toISOString(),by:user?.name||user?.email||"?",role,action:"Requested",note:""}]}));
    setModal(null);});
  const decideReq=(m,d)=>run(async()=>{const r=await freshReq(allReq.find(x=>x.id===m.id));const amt=r.amount;
    if(d==="back"){if(!String(m.note||"").trim())throw new Error("Say why you are sending it back (in the comment box).");
      localReq(await db.updateImprestRequest(r.id,{status:"returned",history:hist(r,"Sent back",m.note.trim())}));setModal(null);return;}
    const al=m.allowed===""||m.allowed==null?amt:Number(m.allowed);
    if(!(al>0))throw new Error("The amount approved must be more than 0 - to refuse it, send it back.");
    if(al>amt)throw new Error("You can lower the amount but not raise it above what was asked for ("+fmt(amt)+").");
    if(al<amt&&!String(m.cutNote||"").trim())throw new Error("Give a reason for lowering the amount.");
    const last=r.step>=r.chain.length-1;
    if(last&&!confirm("Final approval: "+fmt(al)+" ("+impReqWhat(r).toLowerCase()+") for the week of "+dayTxt(r.weekStart)+".\n\nHQ Accounts then gives the cash and posts it."))return;
    const note=(al<amt?"Lowered to "+fmt(al)+": "+m.cutNote.trim()+". ":"")+String(m.note||"").trim();
    localReq(await db.updateImprestRequest(r.id,{allowed:al<amt?al:null,cut_note:al<amt?m.cutNote.trim():null,history:hist(r,last?"Approved - final":"Approved",note.trim()),...(last?{status:"approved"}:{step:r.step+1})}));setModal(null);});
  const delReq=rq=>run(async()=>{if(!rq||!confirm("Delete this request for "+fmt(rq.amount)+"?"))return;await db.deleteImprestRequest(rq.id);setRequests(prev=>prev.filter(x=>x.id!==rq.id));setModal(null);});
  const giveCash=m=>run(async()=>{const rq=allReq.find(x=>x.id===m.id);if(!m.date)throw new Error("Enter the date the cash was given.");
    if(m.zoho&&!String(m.inputtedBy||"").trim())throw new Error('Fill in "Inputted by" for Zoho, or untick "Also send Journal 1 to Zoho Books".');
    if(m.zoho&&!String(m.znotes||"").trim())throw new Error("Write the narration for Zoho.");
    const row=toIC(await db.addImprestCash({week_start:rq.weekStart,date:m.date,amount:rq.approvedAmount,kind:rq.kind,note:String(m.note||"").trim()||null,request_id:rq.id}));setCash(prev=>[...prev,row]);setModal(null);
    if(m.zoho){impWho(m.inputtedBy);
      try{const j=await impZohoCall("POST",{doc:"j1",cashId:row.id,date:m.date,notes:m.znotes.trim(),inputtedBy:m.inputtedBy.trim()});setCash(prev=>prev.map(c=>c.id===row.id?toIC(j.row):c));}
      catch(e){setMsg("The cash is recorded, but it did not reach Zoho: "+e.message+" Use 'Send to Zoho' on the cash line to try again.");}}});
  // send a journal (or record one already entered in Zoho by hand)
  const postZoho=m=>run(async()=>{const isJ1=m.doc==="j1";
    if(!m.date)throw new Error("Pick the date.");if(!String(m.notes||"").trim())throw new Error("Write the narration (Zoho needs notes).");
    if(!String(m.inputtedBy||"").trim())throw new Error('Fill in "Inputted by" - Zoho requires it.');
    impWho(m.inputtedBy);
    if(!confirm((m.manual?"Record that "+(isJ1?"Journal 1":"Journal 2")+" was entered in Zoho by hand":(m.update?"Update ":"Send ")+(isJ1?"Journal 1":"Journal 2")+(m.update?" in":" to")+" Zoho Books")+" ("+fmt(m.total)+", "+m.date+")?"))return;
    const j=await impZohoCall("POST",{doc:m.doc,[isJ1?"cashId":"voucherId"]:m.id,date:m.date,notes:m.notes.trim(),inputtedBy:m.inputtedBy.trim(),accounts:m.accounts,manual:!!m.manual,reference:String(m.reference||"").trim()});
    if(isJ1)setCash(prev=>prev.map(c=>c.id===m.id?toIC(j.row):c));else local(j.row);
    setModal(null);});
  const printV=v=>{const w=window.open("","_blank");if(!w)return;const esc=s=>String(s??"").replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[c]));const e=L[v.weekStart]||{opening:0,collected:0,used:0,left:0,cash:[]};
    const rows=v.lines.map((l,i)=>"<tr><td>"+(i+1)+"</td><td>"+esc(l.desc)+"</td><td>"+esc(l.name)+"</td><td>"+esc(l.date?dayTxt(l.date):"")+"</td><td>"+esc(l.category)+"</td><td>"+esc(vehName(l.vehicleId))+"</td><td class=r>"+(Number(l.qty)||0)+"</td><td class=r>"+fmt(Number(l.unitPrice)||0)+"</td><td class=r>"+fmt(impAmt(l))+"</td><td class=r>"+(v.status==="draft"?"":fmt(impAllowed(l)))+"</td></tr>").join("");
    const app=v.history.filter(h=>/^Approved|^Submitted|^Resubmitted/.test(h.action)).map(h=>"<div>"+esc(h.action)+": <b>"+esc(h.by)+"</b> ("+esc(h.role)+"), "+esc(whenTxt(h.at))+"</div>").join("");
    w.document.write("<html><head><title>Petty cash voucher</title><style>body{font-family:Arial,sans-serif;padding:24px;font-size:13px}table{border-collapse:collapse;width:100%;margin:12px 0}td,th{border:1px solid #999;padding:5px 7px;text-align:left;vertical-align:top}.r{text-align:right}h2{margin:0}</style></head><body>"
      +"<h2>MICMAKIN - FLEET PETTY CASH VOUCHER</h2><div>Week "+esc(weekTxt(v.weekStart))+" - "+esc(impStatus(v)[0])+"</div>"
      +"<table><tr><th>#</th><th>Description</th><th>Name</th><th>Date</th><th>Category</th><th>Vehicle</th><th class=r>Qty</th><th class=r>Unit</th><th class=r>Amount</th><th class=r>Approved</th></tr>"+rows
      +"<tr><th colspan=8>TOTAL</th><th class=r>"+fmt(impSum(v.lines,impAmt))+"</th><th class=r>"+(v.status==="draft"?"":fmt(impSum(v.lines,impAllowed)))+"</th></tr></table>"
      +"<div>BROUGHT FORWARD: <b>"+bfTxt(e.opening)+(e.opening<0?" (overspent the week before)":"")+"</b></div><div>CASH COLLECTED: <b>"+fmt(e.collected)+"</b>"+(e.cash.length?" ("+e.cash.map(c=>esc(dayTxt(c.date))+" "+fmt(c.amount)+(c.kind==="extra"?" extra":"")).join(", ")+")":"")+"</div>"
      +"<div>SPENT: <b>"+fmt(e.used)+"</b></div><div>LEFT: <b>"+esc(leftTxt(e.left))+"</b></div>"
      +"<div style='margin-top:14px'>"+app+"</div><script>window.print()</"+"script></body></html>");w.document.close();};

  // ---- what needs doing
  const waiting=all.filter(v=>v.status==="in_approval"&&(isSA||v.chain[v.step]===role)).sort((a,b)=>String(a.submittedAt).localeCompare(String(b.submittedAt)));
  const officeTodo=office?all.filter(v=>v.status==="returned"||(v.kind==="weekly"&&v.status==="draft"&&v.weekStart<thisWeek)).sort((a,b)=>a.weekStart.localeCompare(b.weekStart)):[];
  const weekList=all.filter(v=>v.weekStart===week).sort((a,b)=>(a.kind==="weekly"?0:1)-(b.kind==="weekly"?0:1)||String(a.createdAt).localeCompare(String(b.createdAt)));
  const weeklyThis=weekList.find(v=>v.kind==="weekly");
  // Zoho: is it ready to send, what is still to send, the default narration
  const zReady=!!(zcfg&&!zcfg.error&&zcfg.configured&&zcfg.settings?.pettyCash&&zcfg.settings?.operational);
  const zWhy=!zcfg?"checking Zoho…":zcfg.error?zcfg.error:!zcfg.configured?"Zoho Books is not connected yet - the Zoho Books login has to be added to Vercel":"the Super Admin has to choose the Zoho accounts in Settings → Zoho Books";
  const impWho=v=>{try{if(v!==undefined)localStorage.setItem("fp.zoho.inputtedBy",String(v).trim());return localStorage.getItem("fp.zoho.inputtedBy")||"";}catch(e){return "";}};
  const j1Notes=c=>{const rq=allReq.find(x=>x.id===c.requestId);return("Fleet imprest: "+(c.kind==="extra"?"extra cash":"the week's cash")+" for the week of "+dayTxt(c.weekStart)+(rq&&rq.reason?" - "+rq.reason:"")+".").replace(/₦/g,"N");};
  const j2Lines=v=>(v.lines||[]).filter(l=>l.type!=="owed"&&impAllowed(l)>0);
  const j2Total=v=>impSum(j2Lines(v),impAllowed);
  const j2Owed=v=>impSum((v.lines||[]).filter(l=>l.type==="owed"),impAllowed);
  const j2Notes=v=>("Fleet imprest spent, week "+weekTxt(v.weekStart)+": "+fmt(j2Total(v))+(j2Owed(v)?" (excludes "+fmt(j2Owed(v))+" owed from last week, already in last week's journal)":"")+".").replace(/₦/g,"N");
  const openZoho=(doc,id)=>{setMsg("");const isJ1=doc==="j1";const r=isJ1?allCash.find(x=>x.id===id):all.find(x=>x.id===id);if(!r)return;const z=r.zoho;
    setModal({mode:"zoho",doc,id,date:z?.date||(isJ1?r.date:(r.approvedAt?ngDate(r.approvedAt):todayStr)),notes:z?.notes||(isJ1?j1Notes(r):j2Notes(r)),inputtedBy:z?.inputtedBy||impWho()||user?.name||"",
      accounts:{},manual:!!z?.manual,reference:z?.manual?(z.number||""):"",update:!!(z&&!z.manual),total:isJ1?r.amount:j2Total(r)});};
  const zTodoCash=zPoster?allCash.filter(c=>c.zoho===null).sort((a,b)=>a.date.localeCompare(b.date)):[];
  const zTodoV=zPoster?all.filter(v=>v.kind==="weekly"&&v.status==="approved"&&v.zoho===null).sort((a,b)=>a.weekStart.localeCompare(b.weekStart)):[];
  const zohoOn=allCash.some(c=>c.zoho!==undefined)||all.some(v=>v.zoho!==undefined);
  // cash requests needing this person: their approval step, or (HQ Accounts / Super Admin) cash to give
  const reqTurn=rq=>rq.status==="in_approval"&&(isSA||rq.chain[rq.step]===role);
  const reqToGive=rq=>canCash&&impCanGive(rq,all,allCash);
  const reqMine=allReq.filter(rq=>reqTurn(rq)||reqToGive(rq));
  const reqWaiting=(office&&!isSA?allReq.filter(rq=>rq.status==="in_approval"||rq.status==="returned"):reqMine).sort((a,b)=>String(a.submittedAt||a.createdAt).localeCompare(String(b.submittedAt||b.createdAt)));
  const impUnsettledTxt=w=>{const u=allReq.filter(rq=>rq.weekStart===w&&(rq.status==="in_approval"||(rq.status==="approved"&&!impReqGiven(rq,allCash))));
    return u.length?"\n\nNOTE: cash requested for this week has not been given yet ("+u.map(rq=>fmt(rq.approvedAmount??rq.amount)).join(", ")+"). Once the week is approved, no more cash can be posted to it.":"";};
  const reqAction=rq=>{
    if(reqTurn(rq))return(<button disabled={busy} onClick={()=>{setMsg("");setModal({mode:"review",id:rq.id,allowed:String(rq.allowed??rq.amount),cutNote:rq.cutNote||"",note:""});}} style={btn("#24A148")}>Review</button>);
    if(reqToGive(rq))return(<button disabled={busy} onClick={()=>{setMsg("");setModal({mode:"give",id:rq.id,date:todayStr,note:"",zoho:zReady,inputtedBy:impWho()||user?.name||"",znotes:j1Notes({kind:rq.kind,weekStart:rq.weekStart,requestId:rq.id})});}} style={btn("#24A148")}>Give cash</button>);
    if(office&&rq.status==="returned")return(<button disabled={busy} onClick={()=>{setMsg("");setModal({mode:"request",id:rq.id,week:rq.weekStart,kind:rq.kind,amount:String(rq.amount),reason:rq.reason});}} style={btn("#fff",P,"1.5px solid "+P)}>Change</button>);
    if(office&&rq.status==="in_approval")return(<button disabled={busy} onClick={()=>delReq(rq)} title="Withdraw this request" style={{background:"none",border:"none",cursor:"pointer",padding:2}}><Trash2 size={13} color="#DA1E28"/></button>);
    return null;};
  const reqTable=(list,withWeek)=>(<div style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",minWidth:withWeek?720:620}}>
    <thead><tr style={{background:"#F4F4F4"}}>{[...(withWeek?["Week"]:[]),"Asked","What for","Asked for","Approved","Status",""].map((h,i)=>(<th key={h+i} style={th}>{h}</th>))}</tr></thead>
    <tbody>{list.map(rq=>{const [st,c,bg]=impReqStatus(rq,allCash);const back=rq.status==="returned"?[...rq.history].reverse().find(x=>x.action==="Sent back"):null;return(<tr key={rq.id} style={{verticalAlign:"top"}}>
      {withWeek&&<td style={{...tc,whiteSpace:"nowrap",fontWeight:600}}>{dayTxt(rq.weekStart)}</td>}
      <td style={{...tc,whiteSpace:"nowrap"}}>{rq.submittedAt?dayTxt(ngDate(rq.submittedAt)):"-"}<div style={{fontSize:10,color:"#8D8D8D"}}>{userName(rq.requestedBy)}</div></td>
      <td style={tc}><b>{impReqWhat(rq)}</b>{rq.reason?<div style={{fontSize:11,color:"#525252",whiteSpace:"normal"}}>{rq.reason}</div>:null}</td>
      <td style={{...tc,fontWeight:700}}>{fmt(rq.amount)}</td>
      <td style={tc}>{rq.approvedAmount!=null?<b>{fmt(rq.approvedAmount)}</b>:rq.allowed!=null?<span style={{color:"#B45309"}}>{fmt(rq.allowed)} so far</span>:"-"}{rq.cutNote?<div style={{fontSize:10,color:"#DA1E28"}}>lowered: {rq.cutNote}</div>:null}</td>
      <td style={tc}>{pill(st,c,bg)}{back?<div style={{fontSize:10,color:"#A2191F",marginTop:3,whiteSpace:"normal"}}>{back.by}: {back.note}</div>:null}</td>
      <td style={tc}>{reqAction(rq)}</td></tr>);})}</tbody></table></div>);

  // the week's money (opening + cash collected - spent = left) with the cash entries
  const cashCard=(w,compact)=>{const p=impPrev(L,w);const op=p?(carry?p.left:Math.max(0,p.left)):0;
    const wReq=allReq.filter(rq=>rq.weekStart===w).sort((a,b)=>String(a.createdAt).localeCompare(String(b.createdAt)));
    const e=L[w]||{opening:op,owedIn:p?Math.max(0,-p.left):0,collected:0,used:0,left:op,fixed:false,cash:[],voucher:null};
    return(<div style={card}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:10,flexWrap:"wrap"}}>
        <div><h3 style={{fontSize:14,fontWeight:700,margin:0}}>Cash for the week</h3>
          <div style={{fontSize:11,color:"#8D8D8D",marginTop:2}}>{e.fixed?"Approved - these figures are fixed.":"Counts down as the fleet office adds what it spends."}{!cashReady&&" Recording cash needs a one-time database update (20261027_imprest_cash.sql)."}{isSA&&cashReady&&!requestsReady&&" Cash requests need a one-time database update (20261102_imprest_requests.sql)."}</div></div>
        {!e.fixed&&<div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
          {office&&requestsReady&&<button disabled={busy} onClick={()=>{setMsg("");setModal({mode:"request",week:w,kind:wReq.some(rq=>rq.kind==="weekly")||e.cash.some(c=>c.kind==="weekly")?"extra":"weekly",amount:"",reason:""});}} style={btn(P)}>+ Request cash</button>}
          {canRecordFree&&<button disabled={busy} onClick={()=>{setMsg("");setModal({mode:"cash",week:w,date:todayStr<w?w:todayStr,amount:"",kind:e.cash.some(c=>c.kind==="weekly")?"extra":"weekly",note:""});}} style={requestsReady?btn("#fff","#24A148","1.5px solid #24A148"):btn("#24A148")}>{requestsReady?"Record cash without a request":"+ Record cash collected"}</button>}</div>}
      </div>
      <div style={{display:"grid",gridTemplateColumns:isMob()?"1fr 1fr":"repeat(4,1fr)",gap:10,marginTop:12}}>
        {[["Brought forward",bfTxt(e.opening),p?(e.opening<0?"overspent in the week of "+dayTxt(p.week)+(p.fixed?"":" (estimate)"):p.fixed?"from "+dayTxt(p.week):"estimate - "+dayTxt(p.week)+" not approved yet"):"nothing before this week",e.opening<0?"#DA1E28":"#161616"],
          ["Cash collected",fmt(e.collected),e.cash.length+" collection"+(e.cash.length===1?"":"s"),"#24A148"],
          ["Spent",fmt(e.used),e.voucher?(e.fixed?"approved":e.voucher.status==="in_approval"?"in approval":"so far"):"no voucher yet","#161616"],
          ["Left",leftTxt(e.left),e.left<0?(carry?"brought forward into next week (owed to the fleet office)":"owed to the fleet office next week"):e.fixed?"carried into next week":"if nothing else is spent",e.left<0?"#DA1E28":P]].map(([k,val,sub,c])=>(
          <div key={k} style={{background:"#F7F8FA",borderRadius:10,padding:"10px 12px"}}><div style={{fontSize:11,color:"#6F6F6F",fontWeight:600}}>{k}</div><div style={{fontSize:compact?16:20,fontWeight:800,color:c,marginTop:2}}>{val}</div><div style={{fontSize:10,color:"#8D8D8D",marginTop:2}}>{sub}</div></div>))}
      </div>
      {e.owedIn>0&&<div style={{fontSize:12,color:"#7A4F00",background:"#FFF8E1",padding:"6px 10px",borderRadius:8,marginTop:10}}>The week before was overspent by <b>{fmt(e.owedIn)}</b>. {carry?<>It comes in as <b>{bfTxt(-e.owedIn)}</b> brought forward: this week's cash pays the fleet office back first, and it is not counted as spending a second time.</>:<>That is owed to the fleet office and goes on this week's voucher as a line for the approvers to check.{isSA&&" Run 20261106_imprest_overspend_bf.sql to bring it forward as a negative balance instead (the line counts it twice)."}</>}</div>}
      {wReq.length>0&&<div style={{marginTop:12}}><div style={{fontSize:12,fontWeight:700,color:"#525252",marginBottom:6}}>Cash requested</div>{reqTable(wReq,false)}</div>}
      {e.cash.length>0&&<div style={{overflowX:"auto",marginTop:10}}><table style={{width:"100%",borderCollapse:"collapse",minWidth:zohoOn?620:480}}>
        <thead><tr style={{background:"#F4F4F4"}}>{["Collected on","What for","Note","Recorded by","Amount",...(zohoOn?["Zoho"]:[]),""].map((h,i)=>(<th key={h+i} style={th}>{h}</th>))}</tr></thead>
        <tbody>{e.cash.map(c=>(<tr key={c.id}><td style={tc}>{fmtDayLabel(c.date)}</td><td style={tc}>{c.kind==="extra"?"Extra":"The week's money"}{c.requestId?<div style={{fontSize:10,color:"#8D8D8D"}}>approved request</div>:null}</td><td style={tc}>{c.note||"-"}</td><td style={tc}>{userName(c.recordedBy)||"-"}</td><td style={{...tc,fontWeight:700}}>{fmt(c.amount)}</td>
          {zohoOn&&<td style={tc}>{c.zoho?<span title={"Zoho "+dayTxt(c.zoho.date)+" - sent by "+c.zoho.by} style={{fontSize:11,fontWeight:700,color:"#0043CE",whiteSpace:"nowrap"}}>{impZohoTxt(c.zoho)} ✓{zPoster&&<button onClick={()=>openZoho("j1",c.id)} style={{background:"none",border:"none",color:P,fontSize:11,fontWeight:600,cursor:"pointer",padding:"0 0 0 6px"}}>{c.zoho.manual?"Change":"Update"}</button>}</span>
            :c.zoho===null&&zPoster?<button disabled={busy} onClick={()=>openZoho("j1",c.id)} style={btn("#fff",P,"1.5px solid "+P)}>Send to Zoho</button>:<span style={{fontSize:11,color:"#8D8D8D"}}>Not in Zoho yet</span>}</td>}
          <td style={tc}>{canCash&&!e.fixed&&!c.zoho&&(isSA||c.requestId)&&<button onClick={()=>delCash(c)} title="Remove" style={{background:"none",border:"none",cursor:"pointer",padding:2}}><Trash2 size={13} color="#DA1E28"/></button>}</td></tr>))}</tbody></table></div>}
    </div>);};

  if(!ready)return(<div style={card}><h3 style={{fontSize:15,fontWeight:700,margin:"0 0 6px"}}>Imprest</h3><div style={{fontSize:13,color:"#525252"}}>Imprest needs a one-time database update: run <b>supabase/migrations/20261027_imprest.sql</b> in the Supabase SQL editor.</div></div>);

  // ======== one voucher
  if(open&&ed){
    const v=open;const editing=office&&(v.status==="draft"||v.status==="returned");const approving=impMyTurn(v,role);const approved=v.status==="approved";
    const receiptsOnly=office&&approved&&docReady;
    const lines=ed.lines;const setLine=(i,patch)=>setEd({...ed,lines:lines.map((l,j)=>j===i?{...l,...patch}:l)});
    const prevE=impPrev(L,v.weekStart);const prevV=prevE?.voucher||null;
    const lastAmt=l=>{if(!prevV||!l.category)return null;const m=prevV.lines.filter(x=>x.category===l.category);if(!m.length)return null;return{cat:impSum(m,impAllowed),veh:l.vehicleId?impSum(m.filter(x=>x.vehicleId===l.vehicleId),impAllowed):null};};
    const amtTot=impSum(lines,impAmt),allowedTot=impSum(lines,impAllowed);
    const pend=v.kind==="weekly"&&editing?pendingBefore(v.weekStart):[];
    const receiptsChanged=receiptsOnly&&lines.some(l=>(l.receipt||"")!==((v.lines.find(x=>x.id===l.id)||{}).receipt||""));
    const cats=[...IMP_CATS,"Owed from last week"].map(c=>[c,impSum(lines.filter(l=>l.category===c),v.status==="draft"||v.status==="returned"?impAmt:impAllowed)]).filter(([,t])=>t>0);
    const steps=["Submitted",...(v.chain.length?v.chain:(chain||IMP_DEFAULT_CHAIN))];
    const stepState=i=>{if(v.status==="draft")return"todo";if(v.status==="returned")return i===0?"back":"todo";if(approved)return"done";if(i===0)return"done";return i-1<v.step?"done":i-1===v.step?"now":"todo";};
    const cellIn={...inp,padding:"6px 8px",fontSize:12};
    return(<div>
      <button onClick={()=>setOpenId(null)} style={{display:"flex",alignItems:"center",gap:4,background:"none",border:"none",color:P,fontSize:13,fontWeight:600,cursor:"pointer",padding:0,marginBottom:12}}><ChevronLeft size={16}/>Back to the week</button>
      <div style={card}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:10,flexWrap:"wrap"}}>
          <div><h3 style={{fontSize:16,fontWeight:700,margin:0}}>{v.kind==="weekly"?"Weekly imprest":"Mid-week request: "+(v.title||"")}</h3>
            <div style={{fontSize:12,color:"#8D8D8D",marginTop:2}}>Week {weekTxt(v.weekStart)}</div></div>
          <div style={{display:"flex",gap:8,alignItems:"center"}}>{statusPill(v)}<button onClick={()=>printV(v)} style={btn("#fff","#525252","1.5px solid #E0E0E0")}>Print</button></div>
        </div>
        <div style={{display:"flex",gap:6,flexWrap:"wrap",marginTop:12}}>{steps.map((s,i)=>{const st=stepState(i);return(<span key={s+i} style={{fontSize:11,fontWeight:700,padding:"4px 10px",borderRadius:12,
          background:st==="done"?"#DEFBE6":st==="now"?"#FFF8E1":st==="back"?"#FFF1F1":"#F4F4F4",color:st==="done"?"#24A148":st==="now"?"#B45309":st==="back"?"#DA1E28":"#8D8D8D"}}>{st==="done"?"✓ ":st==="now"?"● ":""}{st==="back"?"Sent back":s}</span>);})}</div>
        {v.status==="returned"&&(()=>{const h=[...v.history].reverse().find(x=>x.action==="Sent back");return h?<div style={{marginTop:12,padding:"8px 12px",borderRadius:8,background:"#FFF1F1",color:"#A2191F",fontSize:12}}><b>Sent back by {h.by} ({h.role}):</b> {h.note} - fix it and submit again; approval starts again from {steps[1]}.</div>:null;})()}
        {pend.length>0&&<div style={{marginTop:12,padding:"8px 12px",borderRadius:8,background:"#FFF8E1",color:"#7A4F00",fontSize:12}}>Keep adding this week's spending. It can be submitted once the {impName(pend[0]).toLowerCase()} is approved, because this week starts from what that week leaves. <button onClick={()=>setOpenId(pend[0].id)} style={{background:"none",border:"none",color:P,fontWeight:600,cursor:"pointer",padding:0,fontSize:12}}>Open it</button></div>}
      </div>

      {v.kind==="weekly"&&cashCard(v.weekStart,true)}

      <div style={card}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8,flexWrap:"wrap",marginBottom:8}}>
          <h3 style={{fontSize:14,fontWeight:700,margin:0}}>What was spent</h3>
          {editing&&<button onClick={()=>setEd({...ed,lines:[...lines,blank()]})} style={btn("#fff",P,"1.5px solid "+P)}>+ Add line</button>}
        </div>
        {editing&&<div style={{fontSize:12,color:"#525252",marginBottom:8}}>Add each expense as it happens - what it was for, who it was for, the date and the amount{docReady?", and attach the receipt":""}. Save as you go; submit at the end of the week.</div>}
        {approving&&<div style={{fontSize:12,color:"#525252",marginBottom:8}}>To refuse or reduce a line, lower its <b>Allowed</b> amount (0 refuses it) and give a reason. What you don't allow stays with the fleet office as cash it still holds.</div>}
        <div style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",minWidth:editing?1180:1000}}>
          <thead><tr style={{background:"#F4F4F4"}}>{["#","Description","Name","Date","Category","Vehicle","Qty","Unit price",...(prevV?["Last week"]:[]),"Amount","Allowed","Receipt",...(editing?[""]:[])].map((h,i)=>(<th key={h+i} style={{...th,whiteSpace:"nowrap"}}>{h}</th>))}</tr></thead>
          <tbody>{lines.map((l,i)=>{const amt=impAmt(l);const al=impAllowed(l);const cut=l.allowed!=null&&l.allowed!==""&&al<amt;const lw=prevV?lastAmt(l):null;const rowEdit=editing&&l.type!=="owed";return(<tr key={l.id||i} style={{verticalAlign:"top"}}>
            <td style={tc}>{i+1}</td>
            <td style={{...tc,minWidth:280,maxWidth:380}}>{rowEdit?<textarea rows={2} style={{...cellIn,resize:"vertical",lineHeight:1.35}} value={l.desc} placeholder="e.g. T/FARE TO & FRO AKURE 2 AND AKURE 4 FOR SOP" onChange={e=>setLine(i,{desc:e.target.value})}/>:<><div style={{fontWeight:700,whiteSpace:"normal",wordBreak:"break-word"}}>{l.desc}</div>{l.type==="owed"&&<div style={{fontSize:10,color:"#8D8D8D",fontWeight:400}}>added automatically - last week was overspent</div>}</>}</td>
            <td style={{...tc,minWidth:120}}>{rowEdit?<input style={cellIn} value={l.name||""} list="imp-names" placeholder="e.g. driver's name" onChange={e=>setLine(i,{name:e.target.value})}/>:(l.name||"-")}</td>
            <td style={{...tc,minWidth:editing?136:80,whiteSpace:"nowrap"}}>{rowEdit?<input type="date" style={cellIn} value={l.date||""} min={v.weekStart} max={impAddDays(v.weekStart,6)} onChange={e=>setLine(i,{date:e.target.value})}/>:(l.date?fmtDayLabel(l.date):"-")}</td>
            <td style={{...tc,minWidth:editing?130:0}}>{rowEdit?<select style={cellIn} value={l.category} onChange={e=>setLine(i,{category:e.target.value})}>{IMP_CATS.map(c=>(<option key={c}>{c}</option>))}</select>:<>{l.category}{l.zohoAccountName?<div title="Zoho expense account" style={{fontSize:10,color:"#8D8D8D"}}>{l.zohoAccountName}</div>:null}</>}</td>
            <td style={{...tc,width:150,maxWidth:160}}>{rowEdit?<select style={{...cellIn,maxWidth:160}} value={l.vehicleId||""} onChange={e=>setLine(i,{vehicleId:e.target.value})}><option value="">-</option>{(vehicles||[]).map(x=>(<option key={x.id} value={x.id}>{vehName(x.id)}</option>))}</select>:(vehName(l.vehicleId)||"-")}</td>
            <td style={{...tc,width:64}}>{rowEdit?<input type="number" min="0" style={cellIn} value={l.qty} onChange={e=>setLine(i,{qty:e.target.value})}/>:(Number(l.qty)||0)}</td>
            <td style={{...tc,width:104}}>{rowEdit?<input type="number" min="0" style={cellIn} value={l.unitPrice} onChange={e=>setLine(i,{unitPrice:e.target.value})}/>:fmt(Number(l.unitPrice)||0)}</td>
            {prevV&&<td style={{...tc,color:"#0043CE",whiteSpace:"nowrap"}} title={"Spent last week on "+l.category+(l.vehicleId?" - in total, and on "+vehName(l.vehicleId):"")}>{lw?<>{fmt(lw.cat)}<div style={{fontSize:10,color:"#8D8D8D"}}>whole category</div>{lw.veh!=null&&<div style={{marginTop:4}}>{fmt(lw.veh)}<div style={{fontSize:10,color:"#8D8D8D"}}>this vehicle</div></div>}</>:"-"}</td>}
            <td style={{...tc,fontWeight:600}}>{fmt(amt)}</td>
            <td style={{...tc,minWidth:approving?150:90}}>{approving?<><input type="number" min="0" style={cellIn} value={l.allowed!=null?l.allowed:amt} onChange={e=>setLine(i,{allowed:e.target.value})}/>{al<amt&&<input style={{...cellIn,marginTop:4}} value={l.cutNote||""} placeholder="Reason (required)" onChange={e=>setLine(i,{cutNote:e.target.value})}/>}</>
              :v.status==="draft"?"-":<>{fmt(al)}{cut&&<div style={{fontSize:10,color:"#DA1E28"}}>lowered: {l.cutNote}</div>}</>}</td>
            <td style={{...tc,minWidth:(rowEdit||receiptsOnly)&&docReady?150:70}}>{(rowEdit||(receiptsOnly&&l.type!=="owed"))&&docReady?<DocUpload folder="imprest" value={l.receipt||""} onChange={p=>setLine(i,{receipt:p||""})}/>:l.receipt?<DocLink path={l.receipt} title="Receipt"/>:<span style={{color:"#C6C6C6"}}>-</span>}</td>
            {editing&&<td style={tc}>{rowEdit&&<button onClick={()=>setEd({...ed,lines:lines.filter((_,j)=>j!==i)})} title="Remove line" style={{background:"none",border:"none",cursor:"pointer",padding:2}}><Trash2 size={14} color="#DA1E28"/></button>}</td>}
          </tr>);})}</tbody>
          <tfoot><tr style={{background:"#F4F4F4",fontWeight:700}}><td style={tc} colSpan={prevV?9:8}>Total</td><td style={tc}>{fmt(amtTot)}</td><td style={tc}>{v.status==="draft"?"-":fmt(allowedTot)}</td><td style={tc}/>{editing&&<td style={tc}/>}</tr></tfoot>
        </table></div>
        {editing&&<datalist id="imp-names">{[...new Set([...(drivers||[]).map(d=>d.name),...all.flatMap(x=>x.lines.map(l=>l.name))].filter(Boolean))].sort().map(n=>(<option key={n} value={n}/>))}</datalist>}
        {cats.length>0&&<div style={{display:"flex",gap:6,flexWrap:"wrap",marginTop:10}}>{cats.map(([c,t])=>(<span key={c} style={{fontSize:11,padding:"3px 9px",borderRadius:10,background:"#F4F4F4",color:"#525252"}}>{c}: <b>{fmt(t)}</b></span>))}</div>}
      </div>

      {v.kind==="weekly"&&approved&&v.zoho!==undefined&&<div style={card}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:10,flexWrap:"wrap"}}>
          <div><h3 style={{fontSize:14,fontWeight:700,margin:0}}>Zoho Books - Journal 2 (spent)</h3>
            <div style={{fontSize:12,color:v.zoho?"#0043CE":"#525252",marginTop:3}}>{v.zoho?<>{impZohoTxt(v.zoho)} ✓ - {fmt(v.zoho.amount)}, {dayTxt(v.zoho.date)}, sent by {v.zoho.by}</>:"Not in Zoho yet."}</div>
            <div style={{fontSize:11,color:"#8D8D8D",marginTop:2}}>Dr each line's expense account / Cr {zcfg?.settings?.pettyCash||"Petty cash imprest admin"}: {fmt(j2Total(v))}{j2Owed(v)?" - the "+fmt(j2Owed(v))+" owed from last week is left out (it is in last week's journal)":""}.</div></div>
          {zPoster&&<button disabled={busy} onClick={()=>openZoho("j2",v.id)} style={v.zoho?btn("#fff",P,"1.5px solid "+P):btn(P)}>{v.zoho?(v.zoho.manual?"Change the record":"Update in Zoho"):"Send Journal 2 to Zoho"}</button>}
        </div></div>}

      <div style={card}>
        <h3 style={{fontSize:14,fontWeight:700,margin:"0 0 8px"}}>{approving?"Your decision":"Actions"}</h3>
        {msg&&<div style={{padding:"8px 12px",borderRadius:8,background:"#FFF1F1",color:"#A2191F",fontSize:12,marginBottom:10}}>{msg}</div>}
        {editing&&<div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
          <button disabled={busy} onClick={saveDraft} style={btn("#fff",P,"1.5px solid "+P)}>Save</button>
          <button disabled={busy||pend.length>0} onClick={submit} style={{...btn(P),opacity:pend.length?0.5:1}}>{v.status==="returned"?"Submit again":"Submit the week for approval"}</button>
          <button disabled={busy} onClick={del} style={btn("#fff","#DA1E28","1.5px solid #FFB3B8")}>Delete</button></div>}
        {approving&&<>
          {isSA&&v.chain[v.step]!=="Super Admin"&&<div style={{fontSize:12,color:"#7A4F00",background:"#FFF8E1",padding:"6px 10px",borderRadius:8,marginBottom:8}}>This step is {v.chain[v.step]}'s. As Super Admin you can act for them.</div>}
          <Field label="Comment (required to send back)"><textarea style={{...inp,minHeight:60}} value={note} onChange={e=>setNote(e.target.value)}/></Field>
          <div style={{display:"flex",gap:8,flexWrap:"wrap"}}><button disabled={busy} onClick={approve} style={btn("#24A148")}>{v.step>=v.chain.length-1?"Approve (final)":"Approve → "+v.chain[v.step+1]}</button>
            <button disabled={busy} onClick={sendBack} style={btn("#fff","#DA1E28","1.5px solid #FFB3B8")}>↩ Send back to fleet office</button></div></>}
        {receiptsChanged&&<button disabled={busy} onClick={saveReceipts} style={btn(P)}>Save receipts</button>}
        {!editing&&!approving&&!receiptsChanged&&<div style={{fontSize:12,color:"#8D8D8D"}}>{v.status==="in_approval"?"Waiting for "+v.chain[v.step]+".":approved?"Approved - the week is fixed."+(receiptsOnly?" Receipts can still be attached.":""):"The fleet office is filling it in."}</div>}
      </div>

      <div style={card}>
        <h3 style={{fontSize:14,fontWeight:700,margin:"0 0 8px"}}>History</h3>
        {v.history.length===0?<div style={{fontSize:12,color:"#8D8D8D"}}>Not submitted yet.</div>:[...v.history].reverse().map((h,i)=>(<div key={i} style={{fontSize:12,padding:"6px 0",borderBottom:"1px solid #F4F4F4"}}><b>{h.action}</b> - {h.by}{h.role?" ("+h.role+")":""}, {whenTxt(h.at)}{h.note?<div style={{color:"#525252",marginTop:2}}>{h.note}</div>:null}</div>))}
      </div>
      {modal&&modalView()}
    </div>);
  }

  // ======== lists
  function cashModal(){const m=modal;return(<Modal title="Cash collected" onClose={()=>setModal(null)}>
    <div style={{fontSize:12,color:"#525252",marginBottom:10}}>For the week {weekTxt(m.week)}. It is added to what the fleet office has to spend this week.</div>
    <Field label="What is it?"><select style={inp} value={m.kind} onChange={e=>setModal({...m,kind:e.target.value})}><option value="weekly">The week's money</option><option value="extra">Extra money during the week</option></select></Field>
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
      <Field label="Collected on"><input type="date" style={inp} value={m.date} max={todayStr} onChange={e=>setModal({...m,date:e.target.value})}/></Field>
      <Field label="Amount (₦)"><input type="number" min="0" style={{...inp,fontWeight:700}} value={m.amount} placeholder="e.g. 30000" onChange={e=>setModal({...m,amount:e.target.value})}/></Field>
    </div>
    <Field label="Note (optional)"><input style={inp} value={m.note} placeholder="e.g. collected by Gbola from accounts" onChange={e=>setModal({...m,note:e.target.value})}/></Field>
    {msg&&<div style={{color:"#DA1E28",fontSize:12,marginBottom:8}}>{msg}</div>}
    <button disabled={busy} onClick={()=>saveCash(m)} style={{...btn("#24A148"),width:"100%",padding:12}}>Save</button>
  </Modal>);}
  function modalView(){return modal.mode==="cash"?cashModal():modal.mode==="request"?requestModal():modal.mode==="review"?reviewModal():modal.mode==="give"?giveModal():modal.mode==="zoho"?zohoModal():null;}
  function requestModal(){const m=modal;const order=(chain&&chain.length?chain:IMP_DEFAULT_CHAIN).join(" → ");return(<Modal title={m.id?"Change the cash request":"Request cash"} onClose={()=>setModal(null)}>
    <div style={{fontSize:12,color:"#525252",marginBottom:10}}>For the week {weekTxt(m.week)}. It goes to {order} to approve; once approved, HQ Accounts gives the cash and posts it.</div>
    <Field label="What is it for?"><select style={inp} value={m.kind} onChange={e=>setModal({...m,kind:e.target.value})}><option value="weekly">The week's money</option><option value="extra">Extra money during the week</option></select></Field>
    <Field label="Amount (₦)"><input type="number" min="0" style={{...inp,fontWeight:700}} value={m.amount} placeholder="e.g. 30000" onChange={e=>setModal({...m,amount:e.target.value})}/></Field>
    <Field label="Reason"><input style={inp} value={m.reason} placeholder={m.kind==="extra"?"e.g. 2 tyres for APP95YD":"e.g. the week's transport, repairs and levies"} onChange={e=>setModal({...m,reason:e.target.value})}/></Field>
    {msg&&<div style={{color:"#DA1E28",fontSize:12,marginBottom:8}}>{msg}</div>}
    <button disabled={busy} onClick={()=>saveReq(m)} style={{...btn(P),width:"100%",padding:12}}>{m.id?"Send again for approval":"Send for approval"}</button>
    {m.id&&<button disabled={busy} onClick={()=>delReq(allReq.find(x=>x.id===m.id))} style={{...btn("#fff","#DA1E28","1.5px solid #FFB3B8"),width:"100%",padding:10,marginTop:8}}>Delete the request</button>}
  </Modal>);}
  function reviewModal(){const m=modal;const rq=allReq.find(x=>x.id===m.id);if(!rq)return null;const last=rq.step>=rq.chain.length-1;
    const al=m.allowed===""?rq.amount:Number(m.allowed);const e=L[rq.weekStart];return(<Modal title="Cash request" onClose={()=>setModal(null)}>
    <div style={{fontSize:13,marginBottom:6}}><b>{impReqWhat(rq)}</b> for the week {weekTxt(rq.weekStart)}</div>
    <div style={{fontSize:12,color:"#525252",marginBottom:4}}>Asked for <b>{fmt(rq.amount)}</b> by {userName(rq.requestedBy)||"the fleet office"}{rq.submittedAt?", "+whenTxt(rq.submittedAt):""}.</div>
    {rq.reason&&<div style={{fontSize:12,color:"#525252",marginBottom:4}}>Reason: {rq.reason}</div>}
    {e&&<div style={{fontSize:12,color:"#525252",marginBottom:4}}>This week so far: brought forward {bfTxt(e.opening)}, cash given {fmt(e.collected)}, spent {fmt(e.used)}{e.owedIn>0&&!carry?"; owed to the fleet office from last week "+fmt(e.owedIn):""}.</div>}
    {rq.history.filter(h=>h.action!=="Requested").map((h,i)=>(<div key={i} style={{fontSize:11,color:"#525252"}}>{h.action} - {h.by}{h.role?" ("+h.role+")":""}{h.note?": "+h.note:""}</div>))}
    {isSA&&rq.chain[rq.step]!=="Super Admin"&&<div style={{fontSize:12,color:"#7A4F00",background:"#FFF8E1",padding:"6px 10px",borderRadius:8,margin:"8px 0"}}>This step is {rq.chain[rq.step]}'s. As Super Admin you can act for them.</div>}
    <div style={{display:"grid",gridTemplateColumns:al<rq.amount?"1fr 1fr":"1fr",gap:12,marginTop:8}}>
      <Field label="Amount to approve (₦)"><input type="number" min="0" style={{...inp,fontWeight:700}} value={m.allowed} onChange={x=>setModal({...m,allowed:x.target.value})}/></Field>
      {al<rq.amount&&<Field label="Reason for lowering it"><input style={inp} value={m.cutNote} onChange={x=>setModal({...m,cutNote:x.target.value})}/></Field>}
    </div>
    <Field label="Comment (required to send back)"><textarea style={{...inp,minHeight:56}} value={m.note} onChange={x=>setModal({...m,note:x.target.value})}/></Field>
    {msg&&<div style={{color:"#DA1E28",fontSize:12,marginBottom:8}}>{msg}</div>}
    <div style={{display:"flex",gap:8,flexWrap:"wrap"}}><button disabled={busy} onClick={()=>decideReq(m,"approve")} style={btn("#24A148")}>{last?"Approve (final)":"Approve → "+rq.chain[rq.step+1]}</button>
      <button disabled={busy} onClick={()=>decideReq(m,"back")} style={btn("#fff","#DA1E28","1.5px solid #FFB3B8")}>↩ Send back to fleet office</button></div>
  </Modal>);}
  function giveModal(){const m=modal;const rq=allReq.find(x=>x.id===m.id);if(!rq)return null;return(<Modal title="Give cash" onClose={()=>setModal(null)}>
    <div style={{fontSize:13,marginBottom:6}}>Approved: <b>{fmt(rq.approvedAmount)}</b> - {impReqWhat(rq).toLowerCase()} for the week {weekTxt(rq.weekStart)}.</div>
    {rq.reason&&<div style={{fontSize:12,color:"#525252",marginBottom:6}}>Reason: {rq.reason}{rq.cutNote?" (lowered from "+fmt(rq.amount)+": "+rq.cutNote+")":""}</div>}
    <div style={{fontSize:12,color:"#525252",marginBottom:10}}>Give the fleet office exactly this amount, then post it here. It is added to what they have to spend that week.</div>
    <Field label="Given on"><input type="date" style={inp} value={m.date} max={todayStr} onChange={e=>setModal({...m,date:e.target.value})}/></Field>
    <Field label="Note (optional)"><input style={inp} value={m.note} placeholder="e.g. cash to Gbola, or the transfer reference" onChange={e=>setModal({...m,note:e.target.value})}/></Field>
    {zPoster&&zohoOn&&<div style={{border:"1px solid #D0E2FF",borderRadius:8,padding:"8px 10px",margin:"2px 0 10px",background:"#F7FBFF"}}>
      <label style={{display:"flex",gap:8,alignItems:"center",fontSize:12,fontWeight:600,cursor:zReady?"pointer":"default"}}><input type="checkbox" checked={!!m.zoho} disabled={!zReady} onChange={e=>setModal({...m,zoho:e.target.checked})}/>Also send Journal 1 to Zoho Books</label>
      {!zReady&&<div style={{fontSize:11,color:"#8D8D8D",marginTop:4}}>Not available now: {zWhy}. It can be sent later from the cash line.</div>}
      {m.zoho&&zReady&&<><div style={{fontSize:11,color:"#525252",margin:"6px 0"}}>Dr {zcfg.settings.pettyCash} / Cr {zcfg.settings.operational}: {fmt(rq.approvedAmount)}{zcfg.settings.location?" - location "+zcfg.settings.location:""}</div>
        <Field label="Inputted by (required by Zoho)"><input style={inp} value={m.inputtedBy} placeholder="Your name" onChange={e=>setModal({...m,inputtedBy:e.target.value})}/></Field>
        <Field label="Narration"><textarea style={{...inp,minHeight:50}} value={m.znotes} onChange={e=>setModal({...m,znotes:e.target.value})}/></Field></>}
    </div>}
    {msg&&<div style={{color:"#DA1E28",fontSize:12,marginBottom:8}}>{msg}</div>}
    <button disabled={busy} onClick={()=>giveCash(m)} style={{...btn("#24A148"),width:"100%",padding:12}}>Post {fmt(rq.approvedAmount)} as given{m.zoho&&zReady?" and send to Zoho":""}</button>
  </Modal>);}
  function zohoModal(){const m=modal;const isJ1=m.doc==="j1";const r=isJ1?allCash.find(x=>x.id===m.id):all.find(x=>x.id===m.id);if(!r)return null;
    const z=r.zoho;const st=zcfg?.settings||{};const cfgAcc=zcfg?.accounts||[];const defs=zcfg?.categoryDefaults||{};
    const accName=id=>(cfgAcc.find(a=>a[0]===id)||[])[1]||id||"";
    const lineAcc=l=>m.accounts[l.id]||l.zohoAccountId||defs[l.category]||defs.Others||"";
    const jl=isJ1?[]:j2Lines(r);const groups={};jl.forEach(l=>{const a=lineAcc(l);groups[a]=(groups[a]||0)+impAllowed(l);});
    const total=isJ1?r.amount:j2Total(r);const pc=st.pettyCash||"Petty cash imprest admin";
    const rows=isJ1?[["Dr",pc,total],["Cr",st.operational||"Operational imprest",total]]:[...Object.entries(groups).map(([a,t])=>["Dr",accName(a),t]),["Cr",pc,total]];
    const canSend=m.manual||zReady;
    return(<Modal title={isJ1?"Journal 1 - cash given":"Journal 2 - spent"} onClose={()=>setModal(null)}>
    <div style={{fontSize:12,color:"#525252",marginBottom:8}}>{isJ1?<>{r.kind==="extra"?"Extra cash":"The week's cash"} for the week {weekTxt(r.weekStart)}, given {fmtDayLabel(r.date)}.</>:<>Week {weekTxt(r.weekStart)} - approved spending.{j2Owed(r)?" The "+fmt(j2Owed(r))+" owed from last week is left out: that spending is already in last week's Journal 2.":""}</>}</div>
    {z&&<div style={{fontSize:12,background:"#D0E2FF",color:"#0043CE",borderRadius:8,padding:"6px 10px",marginBottom:8}}>Already recorded: {impZohoTxt(z)} - {fmt(z.amount)}, {fmtDayLabel(z.date)}, by {z.by}{z.updates?" (updated "+z.updates+"x)":""}.{z.manual?"":" Sending again updates the same journal."}</div>}
    {!isJ1&&<div style={{overflowX:"auto",marginBottom:8}}><table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
      <thead><tr style={{background:"#F4F4F4"}}>{["Line","Approved","Expense account"].map(h=>(<th key={h} style={th}>{h}</th>))}</tr></thead>
      <tbody>{jl.map(l=>(<tr key={l.id}><td style={tc}>{l.desc}<div style={{fontSize:10,color:"#8D8D8D"}}>{l.category}</div></td><td style={tc}>{fmt(impAllowed(l))}</td>
        <td style={tc}>{m.manual?accName(lineAcc(l)):<select style={{...inp,padding:"5px 8px",fontSize:12,maxWidth:260}} value={lineAcc(l)} onChange={x=>setModal({...m,accounts:{...m.accounts,[l.id]:x.target.value}})}>{[...cfgAcc].sort((a,b)=>a[1].localeCompare(b[1])).map(a=>(<option key={a[0]} value={a[0]}>{a[1]}</option>))}</select>}</td></tr>))}</tbody></table></div>}
    <table style={{width:"100%",borderCollapse:"collapse",fontSize:12,marginBottom:10}}>
      <thead><tr style={{background:"#F4F4F4"}}>{["","Account","Debit","Credit"].map((h,i)=>(<th key={h+i} style={th}>{h}</th>))}</tr></thead>
      <tbody>{rows.map(([dc,a,t],i)=>(<tr key={i}><td style={tc}>{dc}</td><td style={{...tc,fontWeight:600}}>{a}</td><td style={tc}>{dc==="Dr"?fmt(t):""}</td><td style={tc}>{dc==="Cr"?fmt(t):""}</td></tr>))}</tbody></table>
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
      <Field label="Date"><input type="date" style={inp} value={m.date} onChange={x=>setModal({...m,date:x.target.value})}/></Field>
      <Field label="Inputted by (required by Zoho)"><input style={inp} value={m.inputtedBy} placeholder="Your name" onChange={x=>setModal({...m,inputtedBy:x.target.value})}/></Field>
    </div>
    <Field label="Narration (Zoho notes)"><textarea style={{...inp,minHeight:56}} value={m.notes} onChange={x=>setModal({...m,notes:x.target.value})}/></Field>
    {(!z||z.manual)&&<label style={{display:"flex",gap:8,alignItems:"center",fontSize:12,margin:"0 0 6px"}}><input type="checkbox" checked={!!m.manual} disabled={!!z?.manual} onChange={x=>setModal({...m,manual:x.target.checked})}/>Already entered in Zoho by hand - just record it here</label>}
    {m.manual&&<Field label="Zoho journal number (optional)"><input style={inp} value={m.reference} placeholder="e.g. JE-00412" onChange={x=>setModal({...m,reference:x.target.value})}/></Field>}
    {!canSend&&<div style={{fontSize:12,color:"#7A4F00",background:"#FFF8E1",borderRadius:8,padding:"6px 10px",marginBottom:8}}>Cannot send yet: {zWhy}.</div>}
    {msg&&<div style={{color:"#DA1E28",fontSize:12,marginBottom:8}}>{msg}</div>}
    <button disabled={busy||!canSend} onClick={()=>postZoho(m)} style={{...btn(P),width:"100%",padding:12,opacity:canSend?1:0.5}}>{m.manual?"Record as entered by hand":m.update?"Update in Zoho":"Send to Zoho"}</button>
  </Modal>);}
  const tabBtn=(id,label,n)=>(<button key={id} onClick={()=>setView(id)} style={{padding:"8px 16px",borderRadius:8,border:view===id?`1.5px solid ${P}`:"1.5px solid #E0E0E0",background:view===id?"#D0E2FF":"#fff",color:view===id?P:"#525252",fontSize:13,fontWeight:600,cursor:"pointer"}}>{label}{n?<span style={{marginLeft:6,background:"#DA1E28",color:"#fff",borderRadius:9,padding:"0 6px",fontSize:10}}>{n}</span>:null}</button>);
  const vRow=(v,extra)=>(<tr key={v.id} onClick={()=>setOpenId(v.id)} style={{cursor:"pointer"}}>
    <td style={{...tc,fontWeight:600}}>{v.kind==="weekly"?"Weekly imprest":<>Mid-week: {v.title||"request"}</>}<div style={{fontSize:11,color:"#8D8D8D",fontWeight:400}}>week of {dayTxt(v.weekStart)}{extra?" - "+extra:""}</div></td>
    <td style={tc}>{statusPill(v)}</td><td style={tc}>{v.lines.length}</td><td style={tc}>{fmt(impSum(v.lines,impAmt))}</td><td style={tc}>{v.status==="draft"||v.status==="returned"?"-":fmt(impSum(v.lines,impAllowed))}</td></tr>);
  const vTable=(list,extraOf)=>(<div style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",minWidth:560}}>
    <thead><tr style={{background:"#F4F4F4"}}>{["Voucher","Status","Lines","Spent","Allowed"].map(h=>(<th key={h} style={th}>{h}</th>))}</tr></thead>
    <tbody>{list.map(v=>vRow(v,extraOf?extraOf(v):""))}</tbody></table></div>);
  const bookWeeks=Object.keys(L).filter(w=>w>=impMonday(from)&&w<=to).sort();
  const exportCash=()=>downloadCsv(`fleet-imprest-cash_${from}_to_${to}.csv`,["Week","Brought forward","Collected (week's money)","Collected (extra)","Spent","Left","Voucher"],
    bookWeeks.map(w=>{const e=L[w];return[w,e.opening,impSum(e.cash.filter(c=>c.kind!=="extra"),c=>c.amount),impSum(e.cash.filter(c=>c.kind==="extra"),c=>c.amount),e.used,e.left,e.voucher?impStatus(e.voucher)[0]:"none"];}));
  return(<div>
    <div style={{display:"flex",gap:8,marginBottom:14,flexWrap:"wrap"}}>{tabBtn("week","This week")}{tabBtn("waiting","Waiting for "+(office&&!isSA?"approval":"me"),office&&!isSA?0:waiting.length+reqMine.length+zTodoCash.length+zTodoV.length)}{tabBtn("book","Cash book")}</div>
    {msg&&<div style={{padding:"8px 12px",borderRadius:8,background:"#FFF1F1",color:"#A2191F",fontSize:12,marginBottom:10}}>{msg}</div>}
    {view==="week"&&<>
      {officeTodo.length>0&&<div style={{...card,background:"#FFF8E1",border:"1px solid #F1C21B"}}><div style={{fontSize:13,fontWeight:700,color:"#7A4F00",marginBottom:6}}>Needs the fleet office</div>
        {officeTodo.map(v=>(<div key={v.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8,padding:"4px 0",fontSize:12}}><span>{impName(v)} - {v.status==="returned"?"sent back, fix it and submit again":"the week is over: check it and submit it for approval"}</span><button onClick={()=>setOpenId(v.id)} style={btn("#fff",P,"1.5px solid "+P)}>Open</button></div>))}</div>}
      <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:12}}><button onClick={()=>setWeek(impAddDays(week,-7))} style={btn("#fff","#525252","1.5px solid #E0E0E0")}><ChevronLeft size={14}/></button>
        <b style={{fontSize:14}}>Week {weekTxt(week)}</b>
        <button onClick={()=>setWeek(impAddDays(week,7))} disabled={week>=thisWeek} style={{...btn("#fff","#525252","1.5px solid #E0E0E0"),opacity:week>=thisWeek?0.4:1}}><ChevronRight size={14}/></button>
        {week!==thisWeek&&<button onClick={()=>setWeek(thisWeek)} style={{background:"none",border:"none",color:P,fontSize:12,fontWeight:600,cursor:"pointer"}}>This week</button>}</div>
      {cashCard(week)}
      <div style={card}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:10,flexWrap:"wrap",marginBottom:10}}>
          <h3 style={{fontSize:14,fontWeight:700,margin:0}}>This week's voucher</h3>
          {office&&!weeklyThis&&<button disabled={busy} onClick={createWeekly} style={btn(P)}>+ Start this week's voucher</button>}
        </div>
        {weekList.length===0?<div style={{padding:16,textAlign:"center",color:"#8D8D8D",fontSize:13}}>No voucher for this week yet.{office?" Start it and add each expense as it happens.":""}</div>:vTable(weekList)}
      </div>
    </>}
    {view==="waiting"&&zTodoCash.length+zTodoV.length>0&&<div style={card}><h3 style={{fontSize:14,fontWeight:700,margin:"0 0 6px"}}>To send to Zoho Books</h3>
      {!zReady&&<div style={{fontSize:12,color:"#7A4F00",background:"#FFF8E1",borderRadius:8,padding:"6px 10px",marginBottom:8}}>Zoho Books is not ready yet ({zWhy}). You can still record journals that were already entered in Zoho by hand.</div>}
      {zTodoCash.map(c=>(<div key={c.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8,padding:"6px 0",borderBottom:"1px solid #F4F4F4",fontSize:12}}>
        <span><b>Journal 1</b> - {c.kind==="extra"?"extra cash":"the week's cash"} given {dayTxt(c.date)}: <b>{fmt(c.amount)}</b> <span style={{color:"#8D8D8D"}}>(week of {dayTxt(c.weekStart)})</span></span>
        <button disabled={busy} onClick={()=>openZoho("j1",c.id)} style={btn("#fff",P,"1.5px solid "+P)}>Open</button></div>))}
      {zTodoV.map(v=>(<div key={v.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8,padding:"6px 0",borderBottom:"1px solid #F4F4F4",fontSize:12}}>
        <span><b>Journal 2</b> - spent in the week of {dayTxt(v.weekStart)}: <b>{fmt(j2Total(v))}</b></span>
        <button disabled={busy} onClick={()=>openZoho("j2",v.id)} style={btn("#fff",P,"1.5px solid "+P)}>Open</button></div>))}
    </div>}
    {view==="waiting"&&reqWaiting.length>0&&<div style={card}><h3 style={{fontSize:14,fontWeight:700,margin:"0 0 8px"}}>Cash requests</h3>{reqTable(reqWaiting,true)}</div>}
    {view==="waiting"&&<div style={card}>
      {reqWaiting.length>0&&<h3 style={{fontSize:14,fontWeight:700,margin:"0 0 8px"}}>Weekly vouchers</h3>}
      {(office&&!isSA?all.filter(v=>v.status==="in_approval"):waiting).length===0?<div style={{padding:16,textAlign:"center",color:"#8D8D8D",fontSize:13}}>Nothing is waiting{office&&!isSA?" for approval":" for you"}.</div>
        :vTable(office&&!isSA?all.filter(v=>v.status==="in_approval"):waiting,v=>"submitted "+(v.submittedAt?whenTxt(v.submittedAt):"")+(isSA&&v.chain[v.step]!=="Super Admin"?" - at "+v.chain[v.step]:""))}
    </div>}
    {view==="book"&&<div style={card}>
      <div style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap",marginBottom:10}}>
        <span style={{fontSize:12,fontWeight:600,color:"#525252"}}>Weeks from</span><input type="date" value={from} max={to} onChange={e=>setFrom(e.target.value||from)} style={{...inp,width:150,padding:"5px 8px"}}/>
        <span style={{fontSize:12,fontWeight:600,color:"#525252"}}>to</span><input type="date" value={to} min={from} onChange={e=>setTo(e.target.value||to)} style={{...inp,width:150,padding:"5px 8px"}}/>
        <div style={{flex:1}}/><button onClick={exportCash} style={btn("#fff",P,"1.5px solid "+P)}>Export to Excel</button></div>
      <div style={{fontSize:11,color:"#8D8D8D",marginBottom:8}}>Each week: brought forward + cash collected - spent = left, carried into the next week. Weeks not yet approved are estimates.</div>
      {bookWeeks.length===0?<div style={{padding:16,textAlign:"center",color:"#8D8D8D",fontSize:13}}>No imprest in these weeks.</div>:<div style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",minWidth:760}}>
        <thead><tr style={{background:"#F4F4F4"}}>{["Week","Brought forward","Cash collected","Spent","Left","Voucher"].map(h=>(<th key={h} style={{...th,whiteSpace:"nowrap"}}>{h}</th>))}</tr></thead>
        <tbody>{bookWeeks.map(w=>{const e=L[w];return(<tr key={w} onClick={()=>{setWeek(w);setView("week");}} style={{cursor:"pointer"}}><td style={{...tc,fontWeight:600,whiteSpace:"nowrap"}}>{dayTxt(w)}</td><td style={{...tc,color:e.opening<0?"#DA1E28":undefined}}>{bfTxt(e.opening)}</td><td style={{...tc,color:"#24A148"}}>{fmt(e.collected)}</td><td style={tc}>{fmt(e.used)}</td><td style={{...tc,fontWeight:700,color:e.left<0?"#DA1E28":"#161616"}}>{leftTxt(e.left)}{!e.fixed&&<div style={{fontSize:10,color:"#8D8D8D",fontWeight:400}}>estimate</div>}</td><td style={tc}>{e.voucher?statusPill(e.voucher):<span style={{color:"#B45309",fontSize:12}}>no voucher</span>}</td></tr>);})}</tbody>
        <tfoot><tr style={{background:"#F4F4F4",fontWeight:700}}><td style={tc}>Total</td><td style={tc}/><td style={tc}>{fmt(impSum(bookWeeks,w=>L[w].collected))}</td><td style={tc}>{fmt(impSum(bookWeeks,w=>L[w].used))}</td><td style={tc}/><td style={tc}/></tr></tfoot>
      </table></div>}
    </div>}
    {modal&&modalView()}
  </div>);
}

const NAV=[
  {id:"dashboard",path:"/",label:"Dashboard",icon:Home,group:"Overview"},
  {id:"staff-dashboard",path:"/staff-dashboard",label:"My Dashboard",icon:BarChart3,group:"Overview"},
  {id:"diesel",path:"/diesel",label:"Diesel Log",icon:Droplet,group:"Diesel"},
  {id:"diesel-mgmt",path:"/diesel-mgmt",label:"Diesel Management",icon:Package,group:"Diesel"},
  {id:"vehicles",path:"/vehicles",label:"Vehicles",icon:Truck,group:"Fleet"},
  {id:"generators",path:"/generators",label:"Generators",icon:Zap,group:"Fleet"},
  {id:"drivers",path:"/drivers",label:"Drivers",icon:Users,group:"Fleet"},
  {id:"live-map",path:"/live-map",label:"Live Map",icon:MapPin,group:"Fleet"},
  {id:"fuel",path:"/fuel",label:"Fuel & Energy",icon:Fuel,group:"Operations"},
  {id:"workorders",path:"/workorders",label:"Work Orders",icon:FileText,group:"Operations"},
  {id:"papers",path:"/papers",label:"Vehicle Papers",icon:FileCheck,group:"Operations"},
  {id:"service",path:"/service",label:"Service Reminders",icon:Bell,group:"Operations"},
  {id:"inspections",path:"/inspections",label:"Inspections",icon:CheckCircle,group:"Operations"},
  {id:"vendors",path:"/vendors",label:"Vendors",icon:Briefcase,group:"Operations"},
  {id:"gas",path:"/gas",label:"Cooking Gas",icon:Flame,group:"Operations"},
  {id:"imprest",path:"/imprest",label:"Imprest",icon:Wallet,group:"Admin"},
  {id:"reports",path:"/reports",label:"Reports",icon:BarChart3,group:"Admin"},
  {id:"settings",path:"/settings",label:"Settings",icon:Settings,group:"Admin"},
];
// ============================================
// DIESEL MANAGEMENT PAGE - Admin Purchase & Distribution (Phase 2)
// ============================================
// COOKING GAS PAGE -- one row per cylinder: bought -> fixed -> finished
// ============================================
function GasPage({user,locations,gasCylinders,setGasCylinders,gasReady,gasPurchases,setGasPurchases,supplyReady,gasCounts,setGasCounts,countsReady}){
  const isStoreStaff=user?.role==="Store Staff";
  const isAdmin=user?.role==="Super Admin"||user?.role==="Fleet Manager";
  const canWrite=isStoreStaff||isAdmin;
  // From 20261014 gas comes in ONLY through the fleet manager (Makinde): purchases
  // -> send cylinders to stores -> the store accepts. Stores no longer add
  // cylinders; before that migration runs they still can (supplyReady false).
  const staffLocked=isStoreStaff&&supplyReady;
  const userStore=user?.store_location||"";
  const todayStr=ngDate(Date.now());
  const [store,setStore]=useState(isStoreStaff?userStore:"");
  const [from,setFrom]=useState(()=>ngDate(Date.now()-89*864e5));
  const [to,setTo]=useState(todayStr);
  const [modal,setModal]=useState(null);
  const [busy,setBusy]=useState(false);
  const [msg,setMsg]=useState("");
  const [sentStore,setSentStore]=useState("");   // "Gas sent to stores" filter
  const [stockSize,setStockSize]=useState(null);   // main office stock card: which cylinder size
  const [stockFrom,setStockFrom]=useState(()=>ngDate(Date.now()-13*864e5));
  const [stockTo,setStockTo]=useState(()=>ngDate(Date.now()));
  const orange="#E8590C";
  const card={background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",padding:isMob()?14:18,marginBottom:14};
  const btn=(bg,fg,border)=>({padding:"8px 14px",borderRadius:9,border:border||"none",background:bg,color:fg||"#fff",fontSize:12,fontWeight:600,cursor:"pointer"});
  const pill=(t,c,bg)=><span style={{fontSize:11,fontWeight:700,padding:"2px 8px",borderRadius:10,background:bg,color:c,whiteSpace:"nowrap"}}>{t}</span>;
  const kgTxt=v=>v==null?"-":Number(v).toLocaleString()+" kg";
  const all=gasCylinders||[];
  const ofStore=st=>all.filter(c=>c.storeLoc===st);
  const startOf=c=>c.fixedDate||c.purchaseDate;
  const inUse=arr=>arr.filter(c=>c.fixedDate&&!c.finishedDate).sort((a,b)=>a.fixedDate.localeCompare(b.fixedDate));
  const spares=arr=>arr.filter(c=>c.received!==false&&!c.fixedDate).sort((a,b)=>a.purchaseDate.localeCompare(b.purchaseDate));
  const waiting=arr=>arr.filter(c=>c.received===false).sort((a,b)=>a.purchaseDate.localeCompare(b.purchaseDate));
  const daysSoFar=c=>daysFromTo(c.fixedDate,todayStr).length-1;
  const typicalKg=arr=>{const m={};arr.forEach(c=>{m[c.kg]=(m[c.kg]||0)+1;});const best=Object.entries(m).sort((a,b)=>b[1]-a[1])[0];return best?Number(best[0]):50;};
  const usualTxt=(u,kg)=>u?<>about <b>{Math.max(1,Math.round(kg/u))} days</b> for {kg} kg ({Math.round(u*10)/10} kg a day)</>:"not known yet - needs 2 finished cylinders";
  const statusOf=(c,u)=>{if(c.received===false)return pill("Sent - not accepted yet","#B45309","#FFF8E1");if(!c.fixedDate)return pill("Spare - not fixed yet","#525252","#F4F4F4");if(!c.finishedDate)return pill("In use - "+daysSoFar(c)+" day"+(daysSoFar(c)===1?"":"s")+" so far","#0043CE","#EDF5FF");
    const k=gasCheck(c,u);if(!k)return pill("Finished","#525252","#F4F4F4");return k.fast?pill("Ran out fast - usually ~"+k.expected+" days","#DA1E28","#FFF1F1"):pill("Normal (usually ~"+k.expected+" days)","#24A148","#DEFBE6");};

  // ---- saving
  const local=row=>setGasCylinders(prev=>prev.some(c=>c.id===row.id)?prev.map(c=>c.id===row.id?row:c):[row,...prev]);
  const run=async(fn)=>{setBusy(true);setMsg("");try{await fn();setModal(null);}catch(e){setMsg(e.message||String(e));}setBusy(false);};
  const finishThese=async(ids,date)=>{for(const id of ids){const c=all.find(x=>x.id===id);if(!c)continue;if(date<c.fixedDate)throw new Error("The cylinder fixed on "+fmtDayLabel(c.fixedDate)+" cannot run out before that.");local(toGAS(await db.updateGasCylinder(id,{finished_date:date})));}};
  // ---- gas bought by the fleet manager, and what is left at the depot (bought - sent)
  const purch=(gasPurchases||[]).map(p=>{const sent=all.filter(c=>c.purchaseId===p.id);return{...p,sentList:sent,sent:sent.length,left:p.cylinders-sent.length,waitingN:sent.filter(c=>c.received===false).length};});
  // the main office stock card (opening = yesterday's closing; counts become the closing)
  const gasLed=gasLedger({purchases:gasPurchases||[],cylinders:all,counts:gasCounts||[],today:todayStr});
  // cylinders a count found MISSING are taken off the oldest purchases still holding
  // that size, so they can never be "sent"; p.left = what can still be sent
  {const miss={};gasLed.sizes.forEach(k=>{miss[k]=Math.max(0,-(gasLed.unexplained[k]||0));});
    [...purch].sort((a,b)=>a.date.localeCompare(b.date)||String(a.createdAt).localeCompare(String(b.createdAt))).forEach(p=>{const k=Number(p.kgEach);const t=Math.min(miss[k]||0,Math.max(0,p.left));p.missing=t;p.left-=t;if(t)miss[k]-=t;});}
  const hasOpening=purch.some(p=>p.supplier==="OPENING STOCK");   // the opening stock is entered ONCE
  const withLeft=purch.filter(p=>p.left>0).sort((a,b)=>a.date.localeCompare(b.date)||String(a.createdAt).localeCompare(String(b.createdAt)));   // oldest first (FIFO)
  const perCyl=p=>p.cost!=null&&p.cylinders?Math.round(p.cost/p.cylinders):null;
  // what a purchase can still send for a send dated `date`: a send dated on/before the latest
  // count of that size may also use the cylinders that count found missing (it explains them)
  const roomOn=(p,date)=>{const k=Number(p.kgEach);const lc=(gasCounts||[]).filter(c=>c.kgEach===k).reduce((a,c)=>c.date>a?c.date:a,"");
    return p.left+(p.missing&&date<=lc?p.missing:0);};
  // A send recorded LATE (dated before the purchase chosen) is charged to a purchase that already
  // existed on that date. If those are all used up, the latest cylinder sent from them moves onto
  // the chosen purchase and the late one takes its place: same gas, only which purchase paid for
  // it changes (no store has to accept anything again). -> {plan:[[purchase, cylinderToMove|null]], err}
  const sendPlan=(p,date,n)=>{if(!p||!date||!(n>0))return{plan:[]};
    if(date>=p.date){const r=roomOn(p,date);return n>r?{plan:[],err:"Only "+r+" cylinder"+(r===1?"":"s")+" of that purchase "+(r===1?"is":"are")+" left to send."}:{plan:Array.from({length:n},()=>[p,null])};}
    const k=Number(p.kgEach);const plan=[];
    const older=purch.filter(q=>Number(q.kgEach)===k&&q.date<=date).sort((a,b)=>a.date.localeCompare(b.date)||String(a.createdAt).localeCompare(String(b.createdAt)));
    older.forEach(q=>{for(let i=roomOn(q,date);i>0&&plan.length<n;i--)plan.push([q,null]);});
    const movable=all.filter(c=>c.purchaseId&&older.some(q=>q.id===c.purchaseId)&&c.purchaseDate>=p.date).sort((a,b)=>b.purchaseDate.localeCompare(a.purchaseDate)||String(b.createdAt||"").localeCompare(String(a.createdAt||"")));
    const need=n-plan.length;
    if(need>Math.min(roomOn(p,date),movable.length))return{plan:[],err:"No "+kgTxt(k)+" cylinder bought by "+fmtDayLabel(date)+" is free on record, and not enough cylinders sent later can be moved onto "+purchName(p)+" to make room. Check the opening stock and the purchases."};
    movable.slice(0,need).forEach(c=>plan.push([older.find(q=>q.id===c.purchaseId),c]));
    return{plan};};
  // Full cylinders that were already at the main office when tracking started:
  // recorded once like a purchase (supplier OPENING STOCK) and sent to stores
  // from there like any other gas (Makinde, 2026-10-14).
  const OPENING="OPENING STOCK";
  const shortDay=d=>d?fmtDayLabel(d).replace(/^\S+ /,""):"";
  const purchName=p=>p?(p.supplier===OPENING?"Opening stock":(p.supplier||"?"))+" "+shortDay(p.date):"";
  // every cylinder the fleet manager sent, newest first -- one line each
  const sentAll=all.filter(c=>c.purchaseId).sort((a,b)=>b.purchaseDate.localeCompare(a.purchaseDate)||String(b.createdAt).localeCompare(String(a.createdAt)));
  const purchOf=c=>purch.find(p=>p.id===c.purchaseId);
  // Changing a sent cylinder (a mistake in the store, date, size, cost or purchase):
  // if the store had accepted it, the acceptance is cleared so they accept the
  // corrected one, and the cylinder's notes say what it was (Makinde, 2026-10-20).
  // Count the gas at the main office: what the books say for that day, then the
  // count replaces the day's closing (one count per size per day; re-counting replaces it)
  const booksOn=date=>{const l=gasLedger({purchases:gasPurchases||[],cylinders:all,counts:(gasCounts||[]).filter(c=>c.date!==date),today:date});const r=l.days.find(x=>x.date===date);return r?r.by:{};};
  const countsOn=date=>(gasCounts||[]).filter(c=>c.date===date);
  const openCount=()=>{setMsg("");const sz=gasLed.sizes.length?gasLed.sizes:[50];const ex=countsOn(todayStr);
    setModal({mode:"count",date:todayStr,vals:Object.fromEntries(sz.map(k=>[k,(ex.find(c=>c.kgEach===k)?.cylinders??"")+""])),extraKg:"",extraN:"",notes:ex[0]?.notes||""});};
  const openTransfer=c=>{setMsg("");setModal({mode:"transfer",id:c.id,store:c.storeLoc,date:c.purchaseDate,purchaseId:c.purchaseId,kg:String(c.kg),cost:c.cost!=null?String(c.cost):"",notes:c.notes||"",was:c});};
  const delSent=async(c)=>{if(c.fixedDate){alert("This cylinder is already in use at "+c.storeLoc+" (fixed "+fmtDayLabel(c.fixedDate)+"), so it cannot be deleted.");return;}
    if(!confirm("Delete this "+c.kg+" kg cylinder sent to "+c.storeLoc+" on "+fmtDayLabel(c.purchaseDate)+"?"+(c.received!==false?"\n\n"+c.storeLoc+" already accepted it.":"")))return;
    try{await db.deleteGasCylinder(c.id);setGasCylinders(prev=>prev.filter(x=>x.id!==c.id));setModal(null);}catch(e){alert(e.message||String(e));}};
  const openPurchase=(p,kind)=>{setMsg("");setModal(p?{mode:"purchase",kind:p.supplier===OPENING?"opening":"bought",id:p.id,date:p.date,supplier:p.supplier===OPENING?"":p.supplier,cylinders:String(p.cylinders),kgEach:String(p.kgEach),cost:p.cost!=null?String(p.cost):"",notes:p.notes,sentN:p.sent}
    :{mode:"purchase",kind:kind||"bought",date:todayStr,supplier:"",cylinders:"",kgEach:"50",cost:"",notes:"",sentN:0});};
  const openSend=(st,pid)=>{setMsg("");const p=pid?withLeft.find(x=>x.id===pid):withLeft[0];setModal({mode:"send",store:st||"",n:"1",purchaseId:p?p.id:"",date:todayStr,notes:""});};
  const accept=async(list)=>{setBusy(true);setMsg("");
    try{for(const c of list)local(toGAS(await db.updateGasCylinder(c.id,{received_confirmed:true,received_date:todayStr,received_by:user?.uid||null})));}
    catch(e){alert(e.message||String(e));}setBusy(false);};
  const delPurchase=async(p)=>{if(p.sent){alert("Some cylinders from this purchase were already sent to stores - delete those first.");return;}
    if(!confirm("Delete this gas purchase ("+p.cylinders+" x "+p.kgEach+" kg from "+(p.supplier||"?")+", "+fmtDayLabel(p.date)+")?"))return;
    try{await db.deleteGasPurchase(p.id);setGasPurchases(prev=>prev.filter(x=>x.id!==p.id));}catch(e){alert(e.message||String(e));}};
  const openNew=()=>{setMsg("");const arr=ofStore(store);const u=inUse(arr);setModal({mode:"new",purchaseDate:todayStr,kg:String(typicalKg(arr)),cost:"",useNow:true,fixedDate:todayStr,finishIds:u.length===1?[u[0].id]:[],notes:""});};
  const openFinish=()=>{setMsg("");const arr=ofStore(store);const u=inUse(arr);const sp=spares(arr);setModal({mode:"finish",id:u.length===1?u[0].id:"",date:todayStr,fixSpare:sp.length>0,spareId:sp[0]?.id||""});};
  const openFix=()=>{setMsg("");const arr=ofStore(store);const u=inUse(arr);const sp=spares(arr);setModal({mode:"fix",spareId:sp[0]?.id||"",date:todayStr,finishIds:u.length===1?[u[0].id]:[]});};
  const openEdit=c=>{setMsg("");setModal({mode:"edit",id:c.id,purchaseDate:c.purchaseDate,kg:String(c.kg),cost:c.cost!=null?String(c.cost):"",fixedDate:c.fixedDate||"",finishedDate:c.finishedDate||"",notes:c.notes||"",sent:!!c.purchaseId});};
  const saveModal=()=>{const m=modal;
    if(m.mode==="purchase")return run(async()=>{const n=parseInt(m.cylinders,10),kg=parseFloat(m.kgEach);
      if(!m.date)throw new Error("Enter the date.");if(!(n>0))throw new Error("Enter how many cylinders.");if(!(kg>0))throw new Error("Enter the kg of each cylinder.");
      if(m.id&&n<m.sentN)throw new Error(m.sentN+" cylinders from this purchase were already sent - it cannot be fewer than that.");
      const body={date:m.date,supplier:m.kind==="opening"?OPENING:(m.supplier||"").trim(),cylinders:n,kg_each:kg,cost:m.cost===""?null:parseFloat(m.cost),notes:m.notes||""};
      const row=toGP(m.id?await db.updateGasPurchase(m.id,body):await db.addGasPurchase(body));
      setGasPurchases(prev=>m.id?prev.map(p=>p.id===m.id?row:p):[row,...prev]);});
    if(m.mode==="count")return run(async()=>{
      if(!m.date)throw new Error("Enter the date of the count.");
      const entries=Object.entries(m.vals).filter(([,v])=>v!=="").map(([k,v])=>[Number(k),v]);
      if(m.extraKg!==""||m.extraN!==""){const ek=parseFloat(m.extraKg);if(!(ek>0)||m.extraN==="")throw new Error("For another size, enter both its kg and how many there are.");entries.push([ek,m.extraN]);}
      if(!entries.length)throw new Error("Enter how many full cylinders of at least one size you counted.");
      const todo=entries.map(([k,v])=>{const n=Number(v);if(!(Number.isInteger(n)&&n>=0))throw new Error("Enter a whole number (0 or more) for "+k+" kg.");return[k,n];});
      for(const [k,n] of todo){const ex=(gasCounts||[]).find(c=>c.date===m.date&&c.kgEach===k);
        if(ex&&ex.cylinders===n&&ex.notes===(m.notes||""))continue;
        const row=toGSC(ex?await db.updateGasStockCount(ex.id,{cylinders:n,notes:m.notes||""}):await db.addGasStockCount({date:m.date,kg_each:k,cylinders:n,notes:m.notes||""}));
        setGasCounts(prev=>ex?prev.map(c=>c.id===ex.id?row:c):[...prev,row]);}});
    if(m.mode==="transfer")return run(async()=>{const c0=m.was;const kg=parseFloat(m.kg);const p=purch.find(x=>x.id===m.purchaseId);
      if(!m.store)throw new Error("Choose the store.");if(!p)throw new Error("Choose the purchase the gas came from.");if(!(kg>0))throw new Error("Enter the kg.");if(!m.date)throw new Error("Enter the date it was sent.");
      if(m.date<p.date)throw new Error("The gas cannot be sent before it was bought ("+fmtDayLabel(p.date)+").");
      if(m.store!==c0.storeLoc&&c0.fixedDate)throw new Error("This cylinder is already in use at "+c0.storeLoc+" (fixed "+fmtDayLabel(c0.fixedDate)+"), so it cannot be moved to another store.");
      if(c0.fixedDate&&m.date>c0.fixedDate)throw new Error("It was fixed on "+fmtDayLabel(c0.fixedDate)+", so it cannot have been sent after that.");
      if(p.id!==c0.purchaseId&&p.left<1)throw new Error("That purchase has no cylinders left to send.");
      const cost=m.cost===""?null:parseFloat(m.cost);
      const ch=[];if(m.store!==c0.storeLoc)ch.push("sent to "+c0.storeLoc);if(m.date!==c0.purchaseDate)ch.push("sent on "+shortDay(c0.purchaseDate));if(kg!==c0.kg)ch.push(c0.kg+" kg");
      if((cost??null)!==(c0.cost??null))ch.push("cost "+(c0.cost!=null?fmt(c0.cost):"none"));if(p.id!==c0.purchaseId)ch.push("from "+(purchName(purchOf(c0))||"another purchase"));
      const body={notes:m.notes||""};
      if(ch.length){Object.assign(body,{store_location:m.store,purchase_date:m.date,purchase_id:p.id,kg,cost,received_confirmed:false,received_date:null,received_by:null});
        body.notes=((m.notes||"")+" [changed "+shortDay(todayStr)+" by "+(user?.name||"the fleet manager")+" - was "+ch.join(", ")+(c0.received!==false?" - please accept it again":"")+"]").trim();}
      local(toGAS(await db.updateGasCylinder(m.id,body)));});
    if(m.mode==="send")return run(async()=>{const n=parseInt(m.n,10);const p=purch.find(x=>x.id===m.purchaseId);
      if(!m.store)throw new Error("Choose the store.");if(!p)throw new Error("Choose the purchase the gas comes from.");if(!(n>0))throw new Error("Enter how many cylinders.");if(!m.date)throw new Error("Enter the date it was sent.");
      const {plan,err}=sendPlan(p,m.date,n);if(err)throw new Error(err);
      for(const [q,mv] of plan){
        if(mv)local(toGAS(await db.updateGasCylinder(mv.id,{purchase_id:p.id,cost:perCyl(p),
          notes:((mv.notes||"")+" [moved "+shortDay(todayStr)+" by "+(user?.name||"the fleet manager")+": now charged to "+purchName(p)+" - a cylinder sent "+shortDay(m.date)+" to "+m.store+" was recorded late and took its place on "+purchName(q)+"]").trim()})));
        local(toGAS(await db.addGasCylinder({store_location:m.store,purchase_date:m.date,kg:q.kgEach,cost:perCyl(q),purchase_id:q.id,received_confirmed:false,notes:m.notes||""})));}});
    if(m.mode==="new")return run(async()=>{const kg=parseFloat(m.kg);if(!(kg>0))throw new Error("Enter the kg.");
      if(m.useNow&&m.fixedDate<m.purchaseDate)throw new Error("It cannot be fixed before it was bought.");
      if(m.useNow&&m.finishIds.length)await finishThese(m.finishIds,m.fixedDate);
      local(toGAS(await db.addGasCylinder({store_location:store,purchase_date:m.purchaseDate,kg,cost:m.cost===""?null:parseFloat(m.cost),fixed_date:m.useNow?m.fixedDate:null,notes:m.notes||"",...(supplyReady?{received_confirmed:true}:{})})));});
    if(m.mode==="finish")return run(async()=>{if(!m.id)throw new Error("Choose the cylinder that ran out.");await finishThese([m.id],m.date);
      if(m.fixSpare&&m.spareId){const sp=all.find(x=>x.id===m.spareId);if(m.date<sp.purchaseDate)throw new Error("That spare was bought after this date.");local(toGAS(await db.updateGasCylinder(m.spareId,{fixed_date:m.date})));}});
    if(m.mode==="fix")return run(async()=>{if(!m.spareId)throw new Error("Choose the spare cylinder.");const sp=all.find(x=>x.id===m.spareId);if(m.date<sp.purchaseDate)throw new Error("That spare was bought after this date.");
      if(m.finishIds.length)await finishThese(m.finishIds,m.date);local(toGAS(await db.updateGasCylinder(m.spareId,{fixed_date:m.date})));});
    if(m.mode==="edit")return run(async()=>{const kg=parseFloat(m.kg);if(!(kg>0))throw new Error("Enter the kg.");if(m.finishedDate&&!m.fixedDate)throw new Error("A cylinder must be fixed before it can run out.");
      const c0=all.find(c=>c.id===m.id);if(m.fixedDate&&c0&&c0.received===false)throw new Error("Accept this cylinder first - it was sent but has not been accepted yet.");
      local(toGAS(await db.updateGasCylinder(m.id,staffLocked?{fixed_date:m.fixedDate||null,finished_date:m.finishedDate||null,notes:m.notes||""}
        :{purchase_date:m.purchaseDate,kg,cost:m.cost===""?null:parseFloat(m.cost),fixed_date:m.fixedDate||null,finished_date:m.finishedDate||null,notes:m.notes||""})));});
  };
  const del=async(c)=>{if(!confirm("Delete this "+c.kg+" kg cylinder (bought "+fmtDayLabel(c.purchaseDate)+")?"))return;try{await db.deleteGasCylinder(c.id);setGasCylinders(prev=>prev.filter(x=>x.id!==c.id));setModal(null);}catch(e){alert(e.message||String(e));}};

  if(!gasReady)return(<div style={card}><h3 style={{margin:0,fontSize:16}}>Cooking Gas</h3><div style={{marginTop:8,fontSize:13,color:"#7A4F00"}}>This page needs a one-time database update: run <b>supabase/migrations/20261012_gas_cylinders.sql</b> in the Supabase SQL editor.</div></div>);

  // ---- one store
  const storeView=()=>{const arr=ofStore(store);const u=gasUsualRate(arr);const using=inUse(arr);const sp=spares(arr);const tk=typicalKg(arr);
    const wait=waiting(arr);const mine=isStoreStaff&&store===userStore;
    const rows=arr.slice().sort((a,b)=>startOf(b).localeCompare(startOf(a))||String(b.createdAt).localeCompare(String(a.createdAt)));
    const exportStore=()=>downloadCsv(`cooking-gas_${store.replace(/\s+/g,"-")}_${todayStr}.csv`,["Store","Bought","Kg","Cost (NGN)","Fixed","Finished","Days lasted","Kg a day","Check","Notes"],
      rows.map(c=>{const d=gasDays(c),k=gasCheck(c,u);return[store,c.purchaseDate,c.kg,c.cost??"",c.fixedDate||"",c.finishedDate||(c.fixedDate?"still in use":""),d??(c.fixedDate?daysSoFar(c)+" so far":""),d?Math.round(c.kg/d*10)/10:"",!c.fixedDate?"spare":!c.finishedDate?"in use":k?(k.fast?"ran out fast (usually ~"+k.expected+" days)":"normal"):"",c.notes];}));
    return(<>
      <div style={card}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:10,flexWrap:"wrap"}}>
          <div><h3 style={{fontSize:15,fontWeight:700,margin:0}}>Cooking gas - {store}</h3><div style={{fontSize:12,color:"#525252",marginTop:4}}>Usually lasts {usualTxt(u,tk)}</div></div>
          {canWrite&&<div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
            {isAdmin&&supplyReady&&<button onClick={()=>openSend(store)} disabled={!withLeft.length} title={withLeft.length?"":"No gas left at the main office - record a gas purchase or the opening stock first"} style={btn(withLeft.length?orange:"#C6C6C6")}>Send gas here</button>}
            {!staffLocked&&<button onClick={openNew} style={supplyReady?btn("#fff","#525252","1.5px solid #E0E0E0"):btn(orange)}>{supplyReady?"+ Cylinder already here":"+ New cylinder"}</button>}
            {using.length>0&&<button onClick={openFinish} style={btn("#fff",orange,"1.5px solid "+orange)}>Gas finished</button>}
            {sp.length>0&&<button onClick={openFix} style={btn("#fff","#525252","1.5px solid #E0E0E0")}>Fix a spare</button>}
          </div>}
        </div>
        <div style={{display:"flex",gap:10,flexWrap:"wrap",marginTop:12}}>
          {using.length?using.map(c=>(<div key={c.id} style={{padding:"10px 14px",borderRadius:10,background:"#EDF5FF",border:"1px solid #A6C8FF",fontSize:13}}><b>In use:</b> {kgTxt(c.kg)}, fixed {fmtDayLabel(c.fixedDate)} - <b>{daysSoFar(c)} day{daysSoFar(c)===1?"":"s"}</b> so far{u&&daysSoFar(c)>c.kg/u?<span style={{color:"#24A148"}}> (already past the usual {Math.round(c.kg/u)})</span>:null}</div>))
            :<div style={{padding:"10px 14px",borderRadius:10,background:"#F4F4F4",fontSize:13,color:"#525252"}}>No cylinder in use.</div>}
          <div style={{padding:"10px 14px",borderRadius:10,background:"#F4F4F4",fontSize:13}}><b>Spares:</b> {sp.length?sp.length+" ("+sp.reduce((a,c)=>a+c.kg,0).toLocaleString()+" kg) not fixed yet":"none"}</div>
          {wait.length>0&&<div style={{padding:"10px 14px",borderRadius:10,background:"#FFF8E1",border:"1px solid #FFE082",fontSize:13}}><b>Sent, not accepted:</b> {wait.length} ({wait.reduce((a,c)=>a+c.kg,0).toLocaleString()} kg)</div>}
        </div>
      </div>
      {wait.length>0&&<div style={{...card,background:"#FFF8E1",border:"1px solid #FFE082"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:10,flexWrap:"wrap",marginBottom:6}}>
          <b style={{fontSize:14,color:"#7A4F00"}}>{mine?"Gas sent to you - accept it when it arrives":"Waiting for "+store+" to accept"}</b>
          {mine&&wait.length>1&&<button disabled={busy} onClick={()=>accept(wait)} style={btn("#24A148")}>{busy?"Saving...":"Accept all "+wait.length}</button>}
        </div>
        {wait.map(c=>(<div key={c.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:10,padding:"6px 0",borderTop:"1px solid #FFE082",fontSize:13}}>
          <span><b>{kgTxt(c.kg)}</b> cylinder sent {fmtDayLabel(c.purchaseDate)}{c.notes?<span style={{color:"#8D8D8D"}}> - {c.notes}</span>:null}</span>
          {mine&&<button disabled={busy} onClick={()=>accept([c])} style={btn("#24A148")}>Accept</button>}
        </div>))}
        <div style={{fontSize:11,color:"#7A4F00",marginTop:6}}>{mine?"Only accept a cylinder that has actually arrived. Once accepted it is one of your spares - use \"Fix a spare\" when you start using it.":"The store accepts each cylinder when it arrives."}</div>
      </div>}
      <div style={{...card,padding:0,overflow:"hidden"}}>
        <div style={{padding:"12px 16px",display:"flex",justifyContent:"space-between",alignItems:"center",borderBottom:"1px solid #E8ECF1"}}><b style={{fontSize:14}}>Cylinders</b><button onClick={exportStore} disabled={!rows.length} style={btn("#fff",P,"1.5px solid "+P)}>Export to Excel</button></div>
        {rows.length===0?<div style={{padding:24,textAlign:"center",color:"#8D8D8D",fontSize:13}}>{staffLocked?"No gas yet. When the fleet manager sends gas, accept it here, then use \"Fix a spare\" when you start using it."
          :supplyReady?"No gas recorded yet. Use \"Send gas here\" for gas you bought, or \"+ Cylinder already here\" for a cylinder the store already has (enter when it was bought and fixed).":"No gas recorded yet. Use \"+ New cylinder\" to start - for the cylinder already in use, enter when it was bought and fixed."}</div>
        :<div style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",minWidth:820}}><thead><tr style={{background:"#F4F4F4"}}>{[supplyReady?"Arrived":"Bought","Kg","Cost","Fixed","Finished","Lasted","Kg a day","Check",""].map(h=>(<th key={h} style={{...th,whiteSpace:"nowrap"}}>{h}</th>))}</tr></thead>
        <tbody>{rows.map(c=>{const d=gasDays(c);const k=gasCheck(c,u);return(<tr key={c.id} style={{background:k&&k.fast?"#FFF8F8":"transparent"}}>
          <td style={{...tc,whiteSpace:"nowrap"}}>{fmtDayLabel(c.purchaseDate)}</td><td style={{...tc,fontWeight:600}}>{kgTxt(c.kg)}</td><td style={tc}>{c.cost!=null?fmt(c.cost):"-"}</td>
          <td style={{...tc,whiteSpace:"nowrap"}}>{c.fixedDate?fmtDayLabel(c.fixedDate):"-"}</td><td style={{...tc,whiteSpace:"nowrap"}}>{c.finishedDate?fmtDayLabel(c.finishedDate):c.fixedDate?<span style={{color:"#0043CE"}}>still in use</span>:"-"}</td>
          <td style={{...tc,fontWeight:700}}>{d?d+" day"+(d===1?"":"s"):c.fixedDate?<span style={{color:"#8D8D8D",fontWeight:400}}>{daysSoFar(c)} so far</span>:"-"}</td>
          <td style={tc}>{d?Math.round(c.kg/d*10)/10:"-"}</td><td style={tc}>{statusOf(c,u)}</td>
          <td style={tc}>{canWrite&&<button onClick={()=>openEdit(c)} style={btn("#fff","#525252","1.5px solid #E0E0E0")}>Change</button>}</td>
        </tr>);})}</tbody></table></div>}
      </div>
    </>);};

  // ---- all stores (admins)
  const purchasesCard=()=>{if(!supplyReady)return null;
    const inR=d=>d&&d>=from&&d<=to;
    const shown=purch.filter(p=>inR(p.date)||p.left>0||p.waitingN>0).sort((a,b)=>b.date.localeCompare(a.date)||String(b.createdAt).localeCompare(String(a.createdAt)));
    const depotTxt=gasLed.sizes.filter(k=>gasLed.now[k]>0).map(k=>gasLed.now[k]+" x "+k.toLocaleString()+" kg").join(", ");
    const waitAll=waiting(all);const waitStores=[...new Set(waitAll.map(c=>c.storeLoc))];
    const sentTo=p=>{const m={};p.sentList.forEach(c=>{const k=c.storeLoc+"|"+c.purchaseDate;m[k]=m[k]||{st:c.storeLoc,d:c.purchaseDate,n:0,w:0};m[k].n++;if(c.received===false)m[k].w++;});
      return Object.values(m).sort((a,b)=>a.d.localeCompare(b.d)).map(v=>v.st+" "+shortDay(v.d)+(v.n>1?" x"+v.n:"")+(v.w?" ("+v.w+" not accepted)":"")).join(", ");};
    return(<div style={card}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:10,flexWrap:"wrap"}}>
        <div><h3 style={{fontSize:15,fontWeight:700,margin:0}}>Gas bought and sent to stores</h3>
          <div style={{fontSize:11,color:"#8D8D8D",marginTop:2,maxWidth:620}}>The fleet manager records the gas bought, then sends cylinders to stores. A store accepts each cylinder when it arrives; until then it cannot use it.</div></div>
        {isAdmin&&<div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
          <button onClick={()=>openPurchase(null)} style={btn(orange)}>+ Gas purchase</button>
          {!hasOpening&&<button onClick={()=>openPurchase(null,"opening")} style={btn("#fff","#B45309","1.5px solid #FFD8A8")}>+ Opening stock</button>}
          <button onClick={()=>openSend("")} disabled={!withLeft.length} style={btn(withLeft.length?"#FFF4EC":"#F4F4F4",withLeft.length?orange:"#A8A8A8","1.5px solid "+(withLeft.length?orange:"#E0E0E0"))}>Send to a store</button>
        </div>}
      </div>
      <div style={{display:"flex",gap:10,flexWrap:"wrap",marginTop:12}}>
        <div style={{padding:"10px 14px",borderRadius:10,background:"#F4F4F4",fontSize:13}}><b>At the main office now:</b> {depotTxt||"none"}</div>
        <div style={{padding:"10px 14px",borderRadius:10,background:waitAll.length?"#FFF8E1":"#F4F4F4",fontSize:13}}><b>Sent, not accepted yet:</b> {waitAll.length?waitAll.length+" - "+waitStores.slice(0,4).join(", ")+(waitStores.length>4?" +"+(waitStores.length-4)+" more":""):"none"}</div>
      </div>
      {shown.length>0&&<div style={{overflowX:"auto",marginTop:12}}><table style={{width:"100%",borderCollapse:"collapse",minWidth:900}}><thead><tr style={{background:"#F4F4F4"}}>{["Date","Supplier","Cylinders","Cost","Per cylinder","Sent to","Left at main office",""].map(h=>(<th key={h} style={{...th,whiteSpace:"nowrap"}}>{h}</th>))}</tr></thead>
      <tbody>{shown.map(p=>(<tr key={p.id}>
        <td style={{...tc,whiteSpace:"nowrap"}}>{fmtDayLabel(p.date)}</td><td style={{...tc,fontWeight:600}}>{p.supplier===OPENING?<span style={{fontSize:11,fontWeight:700,padding:"2px 8px",borderRadius:10,background:"#FFF8E1",color:"#B45309"}}>Opening stock</span>:(p.supplier||"-")}{p.notes?<div style={{fontSize:10,color:"#8D8D8D",fontWeight:400}}>{p.notes}</div>:null}</td>
        <td style={tc}>{p.cylinders} x {kgTxt(p.kgEach)}</td><td style={tc}>{p.cost!=null?fmt(p.cost):"-"}</td>
        <td style={tc}>{perCyl(p)!=null?fmt(perCyl(p)):"-"}{perCyl(p)!=null&&p.kgEach?<div style={{fontSize:10,color:"#8D8D8D"}}>{fmt(Math.round(p.cost/(p.cylinders*p.kgEach)))}/kg</div>:null}</td>
        <td style={{...tc,fontSize:12}}>{p.sent?sentTo(p):<span style={{color:"#A8A8A8"}}>not sent yet</span>}</td>
        <td style={{...tc,fontWeight:700,color:p.left?"#161616":"#A8A8A8"}}>{p.left||"-"}{p.missing?<div style={{fontSize:10,color:"#DA1E28",fontWeight:600}}>{p.missing} missing (count)</div>:null}</td>
        <td style={tc}>{isAdmin&&<div style={{display:"flex",gap:4}}>
          {p.left>0&&<button onClick={()=>openSend("",p.id)} style={btn("#FFF4EC",orange,"1px solid "+orange)}>Send</button>}
          <button onClick={()=>openPurchase(p)} style={btn("#fff","#525252","1px solid #E0E0E0")}>Change</button>
          {!p.sent&&<button onClick={()=>delPurchase(p)} style={btn("#fff","#DA1E28","1px solid #E0E0E0")}>Delete</button>}
        </div>}</td>
      </tr>))}</tbody></table></div>}
      {!purch.length&&<div style={{padding:"14px 0 2px",color:"#8D8D8D",fontSize:13}}>No gas purchases recorded yet.</div>}
    </div>);};
  const stockCard=()=>{if(!supplyReady||!gasLed.start)return null;
    const sizes=gasLed.sizes;const k=stockSize!=null&&sizes.includes(stockSize)?stockSize:sizes[0];
    const rows=gasLed.days.filter(r=>r.date>=stockFrom&&r.date<=stockTo).map(r=>({date:r.date,...r.by[k]}));
    const sum=f=>rows.reduce((a,r)=>a+(r[f]||0),0);
    const nCounts=rows.filter(r=>r.count).length;
    const sentWho=d=>all.filter(c=>c.purchaseId&&c.purchaseDate===d&&Number(c.kg)===k).map(c=>c.storeLoc).join(", ");
    const varPill=dv=>dv==null?<span style={{color:"#A8A8A8"}}>-</span>:dv===0?pill("Matches","#24A148","#DEFBE6"):dv<0?pill(Math.abs(dv)+" missing","#DA1E28","#FFF1F1"):pill(dv+" more than the books","#B45309","#FFF8E1");
    const preset=v=>{setStockTo(todayStr);setStockFrom(v==="all"?gasLed.start:v==="m"?todayStr.slice(0,8)+"01":ngDate(Date.now()-(v-1)*864e5));};
    const exportStock=()=>downloadCsv(`gas-stock-main-office_${k}kg_${stockFrom}_to_${stockTo}.csv`,["Date","Size (kg)","Opening","Of which opening stock","Bought","Sent to stores","Sent to","Closing","Counted","Books said","Variance"],
      rows.map(r=>[r.date,k,r.open,r.openingStock||"",r.bought||"",r.sent||"",sentWho(r.date),r.close,r.count?r.counted:"",r.count?r.books:"",r.count?r.diff:""]));
    const unexpl=sizes.filter(z=>gasLed.unexplained[z]);
    return(<div style={card}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:10,flexWrap:"wrap"}}>
        <div><h3 style={{fontSize:15,fontWeight:700,margin:0}}>Main office gas stock</h3>
          <div style={{fontSize:11,color:"#8D8D8D",marginTop:2,maxWidth:640}}>A stock card for each cylinder size: each day's opening is the day before's closing, plus gas bought, minus cylinders sent to stores. The opening stock is entered once (tracking started {fmtDayLabel(gasLed.start)}). When someone checks the main office, record a count: it becomes that day's closing and any difference shows as a variance.</div></div>
        {isAdmin&&countsReady&&<button onClick={openCount} style={btn(orange)}>Count stock</button>}
      </div>
      {!countsReady&&isAdmin&&<div style={{marginTop:10,padding:"8px 12px",borderRadius:8,background:"#FFF8E1",color:"#7A4F00",fontSize:12}}>Counting needs a one-time database update: run <b>supabase/migrations/20261020_gas_stock_counts.sql</b> in the Supabase SQL editor.</div>}
      <div style={{display:"flex",gap:8,flexWrap:"wrap",marginTop:12}}>{sizes.map(z=>(<button key={z} onClick={()=>setStockSize(z)} style={btn(z===k?"#FFF4EC":"#fff",z===k?orange:"#525252","1.5px solid "+(z===k?orange:"#E0E0E0"))}>{z.toLocaleString()} kg - {gasLed.now[z]} at the main office now</button>))}</div>
      <div style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap",margin:"12px 0 10px"}}>
        <span style={{fontSize:12,fontWeight:600,color:"#525252"}}>From</span><input type="date" value={stockFrom} max={stockTo} onChange={e=>setStockFrom(e.target.value||gasLed.start)} style={{...inp,width:150,padding:"5px 8px"}}/>
        <span style={{fontSize:12,fontWeight:600,color:"#525252"}}>to</span><input type="date" value={stockTo} min={stockFrom} max={todayStr} onChange={e=>setStockTo(e.target.value||todayStr)} style={{...inp,width:150,padding:"5px 8px"}}/>
        {[["Last 7 days",7],["Last 30 days",30],["This month","m"],["All","all"]].map(([t,v])=>(<button key={t} onClick={()=>preset(v)} style={btn("#fff","#525252","1.5px solid #E0E0E0")}>{t}</button>))}
        <div style={{flex:1}}/><button onClick={exportStock} disabled={!rows.length} style={btn("#fff",P,"1.5px solid "+P)}>Export to Excel</button>
      </div>
      {rows.length===0?<div style={{padding:16,textAlign:"center",color:"#8D8D8D",fontSize:13}}>No days in this range. Tracking started {fmtDayLabel(gasLed.start)}.</div>
      :<div style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",minWidth:760}}>
        <thead><tr><th colSpan={7} style={{...th,textAlign:"left",background:"#FFF4EC",color:orange,fontSize:12,textTransform:"none"}}>{k.toLocaleString()} kg cylinders - every number below is a count of full {k.toLocaleString()} kg cylinders</th></tr>
          <tr style={{background:"#F4F4F4"}}>{["Date","Opening ("+k+" kg)","+ Bought ("+k+" kg)","- Sent to stores ("+k+" kg)","= Closing ("+k+" kg)","Counted ("+k+" kg)","Variance"].map(h=>(<th key={h} style={{...th,whiteSpace:"nowrap"}}>{h}</th>))}</tr></thead>
        <tbody>{rows.map(r=>(<tr key={r.date} style={{background:r.count&&r.diff?"#FFF8F8":"transparent"}}>
          <td style={{...tc,whiteSpace:"nowrap",fontWeight:600}}>{fmtDayLabel(r.date)}</td>
          <td style={tc}>{r.open}{r.openingStock?<div style={{fontSize:10,color:"#B45309"}}>opening stock {r.openingStock}</div>:null}</td>
          <td style={tc}>{r.bought||"-"}</td>
          <td style={tc} title={r.sent?sentWho(r.date):""}>{r.sent?<>{r.sent}<div style={{fontSize:10,color:"#8D8D8D",maxWidth:220,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{sentWho(r.date)}</div></>:"-"}</td>
          <td style={{...tc,fontWeight:700}}>{r.close}{r.count&&r.diff?<div style={{fontSize:10,color:"#8D8D8D",fontWeight:400}}>should be {r.books}</div>:null}</td>
          <td style={tc}>{r.count?<b>{r.counted}</b>:<span style={{color:"#A8A8A8"}}>not counted</span>}</td>
          <td style={tc}>{r.count?varPill(r.diff):<span style={{color:"#A8A8A8"}}>-</span>}</td>
        </tr>))}</tbody>
        {rows.length>1&&<tfoot><tr style={{background:"#F4F4F4",fontWeight:700}}>
          <td style={tc}>Whole period</td><td style={tc}>{rows[0].open}</td><td style={tc}>{sum("bought")}</td><td style={tc}>{sum("sent")}</td><td style={tc}>{rows[rows.length-1].close}</td>
          <td style={{...tc,fontWeight:400,fontSize:12}}>{nCounts} count{nCounts===1?"":"s"}</td><td style={tc}>{nCounts?varPill(sum("diff")):"-"}</td>
        </tr></tfoot>}
      </table></div>}
      {unexpl.length>0&&<div style={{marginTop:10,padding:"8px 12px",borderRadius:8,background:unexpl.some(z=>gasLed.unexplained[z]<0)?"#FFF1F1":"#FFF8E1",color:unexpl.some(z=>gasLed.unexplained[z]<0)?"#A2191F":"#7A4F00",fontSize:12}}>
        <b>Not yet explained</b> (all counts since {fmtDayLabel(gasLed.start)}): {unexpl.map(z=>{const u=gasLed.unexplained[z];return u<0?Math.abs(u)+" x "+z+" kg missing":u+" x "+z+" kg more than the books";}).join(", ")}. Missing cylinders are taken off the oldest purchases, so they cannot be sent.
      </div>}
    </div>);};
  const sentCard=()=>{if(!supplyReady||!sentAll.length)return null;
    const inR=d=>d&&d>=from&&d<=to;
    const rows=sentAll.filter(c=>(!sentStore||c.storeLoc===sentStore)&&(inR(c.purchaseDate)||c.received===false));
    const stores=[...new Set(sentAll.map(c=>c.storeLoc))].sort();
    const accTxt=c=>c.received===false?pill(/\[changed /.test(c.notes||"")?"Changed - waiting to accept again":"Waiting to accept","#B45309","#FFF8E1"):pill("Accepted"+(c.receivedDate?" "+shortDay(c.receivedDate):""),"#24A148","#DEFBE6");
    const useTxt=c=>c.finishedDate?"Finished "+shortDay(c.finishedDate):c.fixedDate?"In use since "+shortDay(c.fixedDate):c.received===false?"-":"Spare";
    const exportSent=()=>downloadCsv(`gas-sent-to-stores_${from}_to_${to}.csv`,["Sent on","Store","Kg","From purchase","Cost (NGN)","Accepted","Accepted on","Fixed","Finished","Notes"],
      rows.map(c=>[c.purchaseDate,c.storeLoc,c.kg,purchName(purchOf(c)),c.cost??"",c.received===false?"no":"yes",c.receivedDate||"",c.fixedDate||"",c.finishedDate||"",c.notes||""]));
    return(<div style={{...card,padding:0,overflow:"hidden"}}>
      <div style={{padding:"12px 16px",display:"flex",alignItems:"center",gap:8,flexWrap:"wrap",borderBottom:"1px solid #E8ECF1"}}>
        <div style={{marginRight:6}}><b style={{fontSize:14}}>Gas sent to stores</b><div style={{fontSize:11,color:"#8D8D8D"}}>One line per cylinder: sent in the dates chosen, plus anything not accepted yet</div></div>
        <select value={sentStore} onChange={e=>setSentStore(e.target.value)} style={{...inp,width:170,padding:"5px 8px"}}><option value="">All stores</option>{stores.map(st=>(<option key={st} value={st}>{st}</option>))}</select>
        <span style={{fontSize:12,color:"#525252"}}>Sent from</span><input type="date" value={from} max={to} onChange={e=>setFrom(e.target.value)} style={{...inp,width:150,padding:"5px 8px"}}/>
        <span style={{fontSize:12,color:"#525252"}}>to</span><input type="date" value={to} min={from} max={todayStr} onChange={e=>setTo(e.target.value||todayStr)} style={{...inp,width:150,padding:"5px 8px"}}/>
        <div style={{flex:1}}/><button onClick={exportSent} disabled={!rows.length} style={btn("#fff",P,"1.5px solid "+P)}>Export to Excel</button>
      </div>
      {rows.length===0?<div style={{padding:20,textAlign:"center",color:"#8D8D8D",fontSize:13}}>No gas sent in these dates.</div>
      :<div style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",minWidth:900}}><thead><tr style={{background:"#F4F4F4"}}>{["Sent on","Store","Cylinder","From purchase","Cost","Accepted","At the store",""].map(h=>(<th key={h} style={{...th,whiteSpace:"nowrap"}}>{h}</th>))}</tr></thead>
      <tbody>{rows.map(c=>(<tr key={c.id} style={{background:c.received===false?"#FFFCF2":"transparent"}}>
        <td style={{...tc,whiteSpace:"nowrap",fontWeight:600}}>{fmtDayLabel(c.purchaseDate)}</td>
        <td style={{...tc,fontWeight:700}}>{c.storeLoc}</td>
        <td style={tc}>{kgTxt(c.kg)}</td>
        <td style={{...tc,fontSize:12}}>{purchName(purchOf(c))||"-"}</td>
        <td style={tc}>{c.cost!=null?fmt(c.cost):"-"}</td>
        <td style={tc}>{accTxt(c)}{c.notes?<div title={c.notes} style={{fontSize:10,color:"#8D8D8D",maxWidth:260,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{c.notes}</div>:null}</td>
        <td style={{...tc,fontSize:12,whiteSpace:"nowrap"}}>{useTxt(c)}</td>
        <td style={tc}>{isAdmin&&<div style={{display:"flex",gap:4}}><button onClick={()=>openTransfer(c)} style={btn("#fff","#525252","1px solid #E0E0E0")}>Change</button>{!c.fixedDate&&<button onClick={()=>delSent(c)} style={btn("#fff","#DA1E28","1px solid #E0E0E0")}>Delete</button>}</div>}</td>
      </tr>))}</tbody></table></div>}
    </div>);};
  const allView=()=>{const stores=[...new Set([...(locations||[]),...all.map(c=>c.storeLoc)])].filter(st=>ofStore(st).length).sort();
    const inR=d=>d&&d>=from&&d<=to;
    const rows=stores.map(st=>{const arr=ofStore(st);const u=gasUsualRate(arr);const bought=arr.filter(c=>inR(c.purchaseDate));const fin=arr.filter(c=>inR(c.finishedDate));
      const last=arr.filter(c=>c.finishedDate).sort((a,b)=>b.finishedDate.localeCompare(a.finishedDate))[0];
      return{st,u,tk:typicalKg(arr),using:inUse(arr),sp:spares(arr),wait:waiting(arr),boughtN:bought.length,boughtKg:bought.reduce((a,c)=>a+c.kg,0),cost:bought.reduce((a,c)=>a+(c.cost||0),0),fast:fin.filter(c=>{const k=gasCheck(c,u);return k&&k.fast;}).length,last,lastK:last?gasCheck(last,u):null};});
    const exportAll=()=>downloadCsv(`cooking-gas_all-stores_${from}_to_${to}.csv`,["Store","In use since","Days so far","Spares","Cylinders bought","Kg bought","Cost (NGN)","Usual days per cylinder","Usual kg a day","Last finished","Last lasted (days)","Ran out fast in period"],
      rows.map(r=>[r.st,r.using[0]?.fixedDate||"",r.using[0]?daysSoFar(r.using[0]):"",r.sp.length,r.boughtN,r.boughtKg,r.cost||"",r.u?Math.round(r.tk/r.u):"",r.u?Math.round(r.u*10)/10:"",r.last?.finishedDate||"",r.last?gasDays(r.last):"",r.fast]));
    return(<div style={{...card,padding:0,overflow:"hidden"}}>
      <div style={{padding:"12px 16px",display:"flex",alignItems:"center",gap:8,flexWrap:"wrap",borderBottom:"1px solid #E8ECF1"}}>
        <b style={{fontSize:14,marginRight:6}}>All stores</b>
        <span style={{fontSize:12,color:"#525252"}}>Bought from</span><input type="date" value={from} max={to} onChange={e=>setFrom(e.target.value)} style={{...inp,width:150,padding:"5px 8px"}}/>
        <span style={{fontSize:12,color:"#525252"}}>to</span><input type="date" value={to} min={from} max={todayStr} onChange={e=>setTo(e.target.value||todayStr)} style={{...inp,width:150,padding:"5px 8px"}}/>
        <div style={{flex:1}}/><button onClick={exportAll} disabled={!rows.length} style={btn("#fff",P,"1.5px solid "+P)}>Export to Excel</button>
      </div>
      {rows.length===0?<div style={{padding:24,textAlign:"center",color:"#8D8D8D",fontSize:13}}>No cooking gas recorded at any store yet. Choose a store above to add its cylinders.</div>
      :<div style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",minWidth:900}}><thead><tr style={{background:"#F4F4F4"}}>{["Store","In use","Spares","Not accepted",supplyReady?"Received in period":"Bought in period","Cost","Usually lasts","Last cylinder","Ran out fast"].map(h=>(<th key={h} style={{...th,whiteSpace:"nowrap"}}>{h}</th>))}</tr></thead>
      <tbody>{rows.map(r=>(<tr key={r.st} onClick={()=>setStore(r.st)} style={{cursor:"pointer",background:r.fast?"#FFF8F8":"transparent"}}>
        <td style={{...tc,fontWeight:700}}>{r.st}</td>
        <td style={tc}>{r.using.length?<>{fmtDayLabel(r.using[0].fixedDate)} <span style={{color:"#8D8D8D"}}>({daysSoFar(r.using[0])} days)</span></>:<span style={{color:"#A8A8A8"}}>none</span>}</td>
        <td style={tc}>{r.sp.length||"-"}</td>
        <td style={{...tc,color:r.wait.length?"#B45309":"#A8A8A8",fontWeight:r.wait.length?700:400}}>{r.wait.length||"-"}</td>
        <td style={tc}>{r.boughtN?r.boughtN+" ("+r.boughtKg.toLocaleString()+" kg)":"-"}</td>
        <td style={tc}>{r.cost?fmt(r.cost):"-"}</td>
        <td style={tc}>{r.u?"~"+Math.round(r.tk/r.u)+" days / "+r.tk+" kg":<span style={{color:"#A8A8A8"}}>not known yet</span>}</td>
        <td style={tc}>{r.last?<>{gasDays(r.last)} days {r.lastK?(r.lastK.fast?pill("fast","#DA1E28","#FFF1F1"):pill("normal","#24A148","#DEFBE6")):null}</>:"-"}</td>
        <td style={{...tc,fontWeight:700,color:r.fast?"#DA1E28":"#A8A8A8"}}>{r.fast||"-"}</td>
      </tr>))}</tbody></table></div>}
    </div>);};

  const m=modal;const sArr=ofStore(store);const usingNow=inUse(sArr);const spareNow=spares(sArr);
  const finishPicker=(ids,set)=>usingNow.length>0&&<div style={{padding:"10px 12px",borderRadius:8,background:"#FFF4EC",marginBottom:12,fontSize:12}}>
    <div style={{fontWeight:700,marginBottom:6}}>Did the cylinder in use run out on this date?</div>
    {usingNow.map(c=>(<label key={c.id} style={{display:"flex",gap:8,alignItems:"center",marginBottom:4,cursor:"pointer"}}><input type="checkbox" checked={ids.includes(c.id)} onChange={e=>set(e.target.checked?[...ids,c.id]:ids.filter(x=>x!==c.id))}/>{kgTxt(c.kg)} fixed {fmtDayLabel(c.fixedDate)} - mark it finished</label>))}
  </div>;
  return(<div>
    <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:14,flexWrap:"wrap"}}>
      <h2 style={{fontSize:20,fontWeight:800,margin:0,display:"flex",alignItems:"center",gap:8}}><Flame size={20} color={orange}/>Cooking Gas</h2>
      {!isStoreStaff&&<select value={store} onChange={e=>setStore(e.target.value)} style={{...inp,width:220,padding:"6px 10px"}}><option value="">All stores</option>{(locations||[]).map(l=>(<option key={l} value={l}>{l}</option>))}</select>}
    </div>
    <div style={{fontSize:12,color:"#8D8D8D",marginBottom:14,maxWidth:760}}>{supplyReady?"The fleet manager records the gas bought and sends cylinders to stores; each store accepts what arrives, then records when a cylinder is fixed (started being used) and when it finishes. The app works out how long cylinders usually last at each store and flags one that runs out much faster."
      :"Gas can only be measured when a cylinder runs out, so record each cylinder: when it was bought, when it was fixed (started being used) and when it finished. The app works out how long cylinders usually last at each store and flags one that runs out much faster."}</div>
    {store?storeView():<>{isAdmin&&purchasesCard()}{isAdmin&&stockCard()}{isAdmin&&sentCard()}{allView()}</>}
    {m&&<Modal title={m.mode==="purchase"?(m.kind==="opening"?"Opening stock at the main office":m.id?"Change gas purchase":"Gas purchase"):m.mode==="count"?"Count the gas at the main office":m.mode==="transfer"?"Change gas sent to a store":m.mode==="send"?"Send gas to a store":m.mode==="new"?(supplyReady?"Cylinder already at the store":"New gas cylinder"):m.mode==="finish"?"Gas finished":m.mode==="fix"?"Fix a spare cylinder":"Change cylinder"} onClose={()=>setModal(null)}>
      {m.mode==="purchase"&&<>
        {!m.id&&(!hasOpening||m.kind==="opening")&&<Field label="What are you recording?"><div style={{display:"flex",gap:8,flexWrap:"wrap"}}>{[["bought","Gas bought"],["opening","Opening stock (already at the main office)"]].map(([v,t])=>(<button key={v} onClick={()=>setModal({...m,kind:v})} style={btn(m.kind===v?"#FFF4EC":"#fff",m.kind===v?orange:"#525252","1.5px solid "+(m.kind===v?orange:"#E0E0E0"))}>{t}</button>))}</div></Field>}
        {m.kind==="opening"&&<div style={{fontSize:12,color:"#525252",marginBottom:10}}>Full cylinders that were already at the main office when we started recording gas. They are sent to stores from here like any gas bought.</div>}
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
          <Field label={m.kind==="opening"?"Counted on":"Bought on"}><input type="date" style={inp} value={m.date} max={todayStr} onChange={e=>setModal({...m,date:e.target.value})}/></Field>
          {m.kind!=="opening"?<Field label="Supplier"><input style={inp} value={m.supplier} placeholder="e.g. gas plant name" onChange={e=>setModal({...m,supplier:e.target.value})}/></Field>:<div/>}
          <Field label="How many cylinders"><input type="number" min="1" step="1" style={{...inp,fontWeight:700}} value={m.cylinders} placeholder="e.g. 4" onChange={e=>setModal({...m,cylinders:e.target.value})}/></Field>
          <Field label="Kg each"><input type="number" style={{...inp,fontWeight:700}} value={m.kgEach} onChange={e=>setModal({...m,kgEach:e.target.value})}/></Field>
          <Field label={m.kind==="opening"?"Value (optional)":"Total cost (optional)"}><input type="number" style={inp} value={m.cost} placeholder="e.g. 380000" onChange={e=>setModal({...m,cost:e.target.value})}/></Field>
        </div>
        {(()=>{const n=parseInt(m.cylinders,10),kg=parseFloat(m.kgEach),c=parseFloat(m.cost);return n>0&&kg>0?<div style={{padding:"8px 12px",borderRadius:8,background:"#F4F4F4",fontSize:12,marginBottom:12}}>{(n*kg).toLocaleString()} kg in all{c>0?<> - <b>{fmt(Math.round(c/n))}</b> a cylinder ({fmt(Math.round(c/(n*kg)))}/kg)</>:null}</div>:null;})()}
        {m.id&&m.sentN>0&&<div style={{fontSize:12,color:"#525252",marginBottom:10}}>{m.sentN} cylinder{m.sentN===1?" was":"s were"} already sent from this purchase. Changing the cost does not change what was charged to those stores.</div>}
        <Field label="Notes (optional)"><input style={inp} value={m.notes} onChange={e=>setModal({...m,notes:e.target.value})}/></Field>
      </>}
      {m.mode==="send"&&(()=>{const p=purch.find(x=>x.id===m.purchaseId);return<>
        <Field label="Store"><select style={inp} value={m.store} onChange={e=>setModal({...m,store:e.target.value})}><option value="">Choose the store...</option>{(locations||[]).map(l=>(<option key={l} value={l}>{l}</option>))}</select></Field>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
          <Field label="How many cylinders"><input type="number" min="1" step="1" style={{...inp,fontWeight:700}} value={m.n} onChange={e=>setModal({...m,n:e.target.value})}/></Field>
          <Field label="Sent on"><input type="date" style={inp} value={m.date} max={todayStr} onChange={e=>setModal({...m,date:e.target.value})}/></Field>
        </div>
        <Field label="From which purchase"><select style={inp} value={m.purchaseId} onChange={e=>setModal({...m,purchaseId:e.target.value})}><option value="">Choose...</option>{withLeft.map(x=>(<option key={x.id} value={x.id}>{fmtDayLabel(x.date)} {x.supplier||""} - {x.left} x {x.kgEach} kg left</option>))}</select></Field>
        {p&&<div style={{padding:"8px 12px",borderRadius:8,background:"#F4F4F4",fontSize:12,marginBottom:12}}>Each cylinder: <b>{kgTxt(p.kgEach)}</b>{perCyl(p)!=null?<>, {fmt(perCyl(p))} charged to the store</>:null}. {p.left} left at the main office from this purchase.</div>}
        {p&&m.date&&m.date<p.date&&(()=>{const {plan,err}=sendPlan(p,m.date,parseInt(m.n,10));if(!plan.length&&!err)return null;
          return<div style={{padding:"8px 12px",borderRadius:8,background:err?"#FFF1F1":"#FFF8E1",color:err?"#A2191F":"#7A4F00",fontSize:12,marginBottom:12}}>
            <b>Sent before this purchase was bought ({fmtDayLabel(p.date)}).</b> {err||<>It will be charged to gas that was at the main office on {fmtDayLabel(m.date)}: {plan.map(([q,mv],i)=>(<span key={i}>{i?"; ":""}<b>{purchName(q)}</b>{mv?<> - its cylinder sent to {mv.storeLoc} on {shortDay(mv.purchaseDate)} moves to {purchName(p)} instead</>:null}</span>))}. Same gas, only which purchase paid for it changes; nobody has to accept anything again.</>}
          </div>;})()}
        <Field label="Notes (optional)"><input style={inp} value={m.notes} placeholder="e.g. driver's name" onChange={e=>setModal({...m,notes:e.target.value})}/></Field>
        <div style={{fontSize:11,color:"#8D8D8D",marginBottom:10}}>The store sees it under Cooking Gas and accepts it when it arrives.</div>
      </>;})()}
      {m.mode==="count"&&(()=>{const bk=booksOn(m.date);const ex=countsOn(m.date);return<>
        <div style={{fontSize:12,color:"#525252",marginBottom:10}}>Count the <b>full</b> cylinders at the main office now, after anything sent today. The count becomes the day's closing stock; any difference from the books shows as a variance.</div>
        <Field label="Counted on"><input type="date" style={inp} value={m.date} max={todayStr} onChange={e=>{const d=e.target.value;const exd=countsOn(d);setModal({...m,date:d,vals:Object.fromEntries(Object.keys(m.vals).map(k=>[k,(exd.find(c=>c.kgEach===Number(k))?.cylinders??"")+""])),notes:exd[0]?.notes||m.notes});}}/></Field>
        {Object.keys(m.vals).sort((a,b)=>b-a).map(k=>{const b=bk[k]?bk[k].books:null;const v=m.vals[k];const dv=(v!==""&&b!=null)?parseInt(v,10)-b:null;return(
          <div key={k} style={{display:"grid",gridTemplateColumns:"1fr auto",gap:10,alignItems:"end",marginBottom:4}}>
            <Field label={Number(k).toLocaleString()+" kg cylinders (full)"}><input type="number" min="0" step="1" style={{...inp,fontWeight:700}} value={v} placeholder="leave empty if not counted" onChange={e=>setModal({...m,vals:{...m.vals,[k]:e.target.value}})}/></Field>
            <div style={{fontSize:12,color:"#525252",paddingBottom:16,whiteSpace:"nowrap"}}>books: <b>{b??"-"}</b>{dv!=null?<> {dv===0?pill("matches","#24A148","#DEFBE6"):dv<0?pill(Math.abs(dv)+" missing","#DA1E28","#FFF1F1"):pill(dv+" more","#B45309","#FFF8E1")}</>:null}</div>
          </div>);})}
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
          <Field label="Another size (kg) - optional"><input type="number" style={inp} value={m.extraKg} placeholder="e.g. 12.5" onChange={e=>setModal({...m,extraKg:e.target.value})}/></Field>
          <Field label="How many of that size"><input type="number" min="0" step="1" style={inp} value={m.extraN} onChange={e=>setModal({...m,extraN:e.target.value})}/></Field>
        </div>
        <Field label="Notes (optional)"><input style={inp} value={m.notes} placeholder="e.g. checked by the fleet manager" onChange={e=>setModal({...m,notes:e.target.value})}/></Field>
        {ex.length>0&&<div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:10,fontSize:11,color:"#0043CE",marginBottom:8}}><span>Already counted on this date - saving replaces those figures.</span>
          <button type="button" disabled={busy} onClick={()=>{if(!confirm("Remove the count of "+fmtDayLabel(m.date)+" ("+ex.map(c=>c.cylinders+" x "+c.kgEach+" kg").join(", ")+")? That day goes back to what the books say."))return;
            run(async()=>{for(const c of ex){await db.deleteGasStockCount(c.id);setGasCounts(prev=>prev.filter(x=>x.id!==c.id));}});}}
            style={{background:"none",border:"none",color:"#DA1E28",fontSize:11,fontWeight:600,cursor:"pointer",padding:0,whiteSpace:"nowrap"}}>Remove this count</button></div>}
      </>;})()}
      {m.mode==="transfer"&&(()=>{const c0=m.was;const opts=purch.filter(x=>x.id===c0.purchaseId||x.left>0);return<>
        {c0.received!==false&&<div style={{padding:"8px 12px",borderRadius:8,background:"#FFF8E1",color:"#7A4F00",fontSize:12,marginBottom:10}}>{c0.storeLoc} already accepted this cylinder{c0.receivedDate?" on "+fmtDayLabel(c0.receivedDate):""}. If you change it, the store will need to accept it again.</div>}
        {c0.fixedDate&&<div style={{fontSize:12,color:"#525252",marginBottom:10}}>It is already {c0.finishedDate?"finished":"in use"} at {c0.storeLoc} (fixed {fmtDayLabel(c0.fixedDate)}), so it cannot be moved to another store.</div>}
        <Field label="Store"><select style={inp} value={m.store} disabled={!!c0.fixedDate} onChange={e=>setModal({...m,store:e.target.value})}>{(locations||[]).map(l=>(<option key={l} value={l}>{l}</option>))}</select></Field>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
          <Field label="Sent on"><input type="date" style={inp} value={m.date} max={c0.fixedDate||todayStr} onChange={e=>setModal({...m,date:e.target.value})}/></Field>
          <Field label="Kg"><input type="number" style={inp} value={m.kg} onChange={e=>setModal({...m,kg:e.target.value})}/></Field>
        </div>
        <Field label="From which purchase"><select style={inp} value={m.purchaseId} onChange={e=>{const p=purch.find(x=>x.id===e.target.value);setModal({...m,purchaseId:e.target.value,kg:p?String(p.kgEach):m.kg,cost:p&&perCyl(p)!=null?String(perCyl(p)):""});}}>{opts.map(x=>(<option key={x.id} value={x.id}>{purchName(x)} - {x.kgEach} kg{x.id===c0.purchaseId?" (this one)":" - "+x.left+" left"}</option>))}</select></Field>
        <Field label="Cost charged to the store (optional)"><input type="number" style={inp} value={m.cost} onChange={e=>setModal({...m,cost:e.target.value})}/></Field>
        <Field label="Notes"><input style={inp} value={m.notes} onChange={e=>setModal({...m,notes:e.target.value})}/></Field>
      </>;})()}
      {m.mode==="new"&&supplyReady&&<div style={{fontSize:12,color:"#525252",marginBottom:10}}>For a cylinder the store already has (e.g. the one in use when you start). Gas you buy from now on: record it under "Gas purchase" and send it to the store.</div>}
      {m.mode==="new"&&<>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
          <Field label="Bought on"><input type="date" style={inp} value={m.purchaseDate} max={todayStr} onChange={e=>setModal({...m,purchaseDate:e.target.value,fixedDate:m.fixedDate===m.purchaseDate?e.target.value:m.fixedDate})}/></Field>
          <Field label="Kg"><input type="number" style={{...inp,fontWeight:700}} value={m.kg} onChange={e=>setModal({...m,kg:e.target.value})}/></Field>
          <Field label="Cost (optional)"><input type="number" style={inp} value={m.cost} placeholder="e.g. 95000" onChange={e=>setModal({...m,cost:e.target.value})}/></Field>
        </div>
        <Field label="Is it being used now?"><div style={{display:"flex",gap:8}}>{[[true,"Yes - fixed"],[false,"No - keep as a spare"]].map(([v,t])=>(<button key={t} onClick={()=>setModal({...m,useNow:v})} style={btn(m.useNow===v?"#FFF4EC":"#fff",m.useNow===v?orange:"#525252","1.5px solid "+(m.useNow===v?orange:"#E0E0E0"))}>{t}</button>))}</div></Field>
        {m.useNow&&<><Field label="Fixed on"><input type="date" style={inp} value={m.fixedDate} min={m.purchaseDate} max={todayStr} onChange={e=>setModal({...m,fixedDate:e.target.value})}/></Field>{finishPicker(m.finishIds,ids=>setModal({...m,finishIds:ids}))}</>}
        <Field label="Notes (optional)"><input style={inp} value={m.notes} onChange={e=>setModal({...m,notes:e.target.value})}/></Field>
      </>}
      {m.mode==="finish"&&<>
        {usingNow.length>1&&<Field label="Which cylinder ran out?"><select style={inp} value={m.id} onChange={e=>setModal({...m,id:e.target.value})}><option value="">Choose...</option>{usingNow.map(c=>(<option key={c.id} value={c.id}>{kgTxt(c.kg)} fixed {fmtDayLabel(c.fixedDate)}</option>))}</select></Field>}
        {usingNow.length===1&&<div style={{fontSize:13,marginBottom:12}}>The {kgTxt(usingNow[0].kg)} cylinder fixed on <b>{fmtDayLabel(usingNow[0].fixedDate)}</b> ran out.</div>}
        <Field label="Ran out on"><input type="date" style={inp} value={m.date} max={todayStr} onChange={e=>setModal({...m,date:e.target.value})}/></Field>
        {spareNow.length>0&&<label style={{display:"flex",gap:8,alignItems:"center",fontSize:13,marginBottom:12,cursor:"pointer"}}><input type="checkbox" checked={m.fixSpare} onChange={e=>setModal({...m,fixSpare:e.target.checked})}/>Fix a spare the same day:
          <select style={{...inp,width:"auto",padding:"4px 8px"}} value={m.spareId} onChange={e=>setModal({...m,spareId:e.target.value})}>{spareNow.map(c=>(<option key={c.id} value={c.id}>{kgTxt(c.kg)} {supplyReady?"arrived":"bought"} {fmtDayLabel(c.purchaseDate)}</option>))}</select></label>}
        {spareNow.length===0&&<div style={{fontSize:12,color:"#8D8D8D",marginBottom:12}}>{staffLocked?"No spare in stock. When the fleet manager sends gas, accept it and then fix it with \"Fix a spare\".":"No spare in stock. When a new one is fixed, use \"+ New cylinder\"."}</div>}
      </>}
      {m.mode==="fix"&&<>
        <Field label="Which spare?"><select style={inp} value={m.spareId} onChange={e=>setModal({...m,spareId:e.target.value})}>{spareNow.map(c=>(<option key={c.id} value={c.id}>{kgTxt(c.kg)} {supplyReady?"arrived":"bought"} {fmtDayLabel(c.purchaseDate)}</option>))}</select></Field>
        <Field label="Fixed on"><input type="date" style={inp} value={m.date} max={todayStr} onChange={e=>setModal({...m,date:e.target.value})}/></Field>
        {finishPicker(m.finishIds,ids=>setModal({...m,finishIds:ids}))}
      </>}
      {m.mode==="edit"&&staffLocked&&<>
        <div style={{fontSize:12,color:"#525252",marginBottom:10}}>{(()=>{const c0=all.find(c=>c.id===m.id);return c0?kgTxt(c0.kg)+" cylinder, arrived "+fmtDayLabel(c0.purchaseDate)+". Only the fleet manager can change its size or cost.":"";})()}</div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
          <Field label="Fixed on (blank = spare)"><input type="date" style={inp} value={m.fixedDate} max={todayStr} onChange={e=>setModal({...m,fixedDate:e.target.value})}/></Field>
          <Field label="Finished on (blank = in use)"><input type="date" style={inp} value={m.finishedDate} max={todayStr} onChange={e=>setModal({...m,finishedDate:e.target.value})}/></Field>
        </div>
        <Field label="Notes"><input style={inp} value={m.notes} onChange={e=>setModal({...m,notes:e.target.value})}/></Field>
      </>}
      {m.mode==="edit"&&!staffLocked&&<>
        {m.sent&&<div style={{fontSize:12,color:"#525252",marginBottom:10}}>This cylinder was sent from a purchase. To change the store, the date sent, its size or cost, use <b>Change</b> under "Gas sent to stores" (All stores view) - the store then accepts it again.</div>}
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
          <Field label={supplyReady?"Arrived / bought on":"Bought on"}><input type="date" style={inp} disabled={!!m.sent} value={m.purchaseDate} max={todayStr} onChange={e=>setModal({...m,purchaseDate:e.target.value})}/></Field>
          <Field label="Kg"><input type="number" style={inp} disabled={!!m.sent} value={m.kg} onChange={e=>setModal({...m,kg:e.target.value})}/></Field>
          <Field label="Cost (optional)"><input type="number" style={inp} disabled={!!m.sent} value={m.cost} onChange={e=>setModal({...m,cost:e.target.value})}/></Field>
          <Field label="Fixed on (blank = spare)"><input type="date" style={inp} value={m.fixedDate} max={todayStr} onChange={e=>setModal({...m,fixedDate:e.target.value})}/></Field>
          <Field label="Finished on (blank = in use)"><input type="date" style={inp} value={m.finishedDate} max={todayStr} onChange={e=>setModal({...m,finishedDate:e.target.value})}/></Field>
        </div>
        <Field label="Notes"><input style={inp} value={m.notes} onChange={e=>setModal({...m,notes:e.target.value})}/></Field>
      </>}
      {msg&&<div style={{padding:10,borderRadius:8,background:"#FFF1F1",color:"#A2191F",fontSize:12,marginBottom:10}}>{msg}</div>}
      <div style={{display:"flex",gap:8,justifyContent:"space-between"}}>
        {m.mode==="transfer"&&!m.was.fixedDate?<button onClick={()=>delSent(m.was)} style={btn("#fff","#DA1E28","1.5px solid #E0E0E0")}>Delete</button>
          :m.mode==="edit"&&!staffLocked?<button onClick={()=>del(all.find(c=>c.id===m.id))} style={btn("#fff","#DA1E28","1.5px solid #E0E0E0")}>Delete</button>:<span/>}
        <button disabled={busy} onClick={saveModal} style={{...btn(busy?"#C6C6C6":orange),padding:"10px 22px",fontSize:13}}>{busy?"Saving...":"Save"}</button>
      </div>
    </Modal>}
  </div>);
}

// ============================================
// DAILY STOCK TAB (Diesel Management, fleet admins) -- main tank, tanker, stores
// ============================================
// NEPA supply hours (20261117_nepa_supply.sql): the hours PHCN (NEPA) says it
// supplied each store each day, typed into a month grid (a cell also takes a
// block pasted from Excel, filling down and right) or pasted from Internal
// Control's PHCN analysis sheet. Managers edit; everyone else reads.
const storeKeyOf=v=>String(v||"").toLowerCase().replace(/chicken\s*republic|\/\s*warehouse|\bcr\b/g,"").replace(/[^a-z0-9]/g,"");
const matchStore=(name,locations)=>{const k=storeKeyOf(name);if(!k)return null;const m=new Map();
  (locations||[]).forEach(l=>{const lk=storeKeyOf(l);if(lk&&!m.has(lk))m.set(lk,l);});return m.get(k)||m.get(k.replace(/1$/,""))||null;};
const NON_STORE_HEADS=/^(days?|date|total|average|s\/?n|no\.?)$/i;
// Excel copies a block as tab-separated text: finds the row of store names, the
// "PHCN HRS" column under each store (or the store's own column when there is
// no second header row) and the day number (1-31) in the first column.
const parsePhcnPaste=(text,locations,month)=>{
  const lines=String(text||"").replace(/\r/g,"").split("\n").map(l=>l.split("\t"));
  const nDays=new Date(Date.UTC(+month.slice(0,4),+month.slice(5,7),0)).getUTCDate();
  let hi=-1;for(let i=0;i<Math.min(lines.length,12);i++){if(lines[i].some((c,j)=>j>0&&matchStore(c,locations))){hi=i;break;}}
  if(hi<0)return{blocks:[],error:"No store names found. Copy from the row with the store names at the top, down to the last day."};
  const starts=[];lines[hi].forEach((c,j)=>{const t=String(c||"").trim();if(j>0&&t&&!NON_STORE_HEADS.test(t))starts.push({j,name:t});});
  const sub=lines[hi+1]&&lines[hi+1].some(c=>/phcn|nepa|gen/i.test(c||""))?lines[hi+1]:null;
  const blocks=starts.map((st,k)=>{const end=k+1<starts.length?starts[k+1].j:Infinity;let col=st.j;
    if(sub){col=sub.findIndex((c,j)=>j>=st.j&&j<end&&/phcn|nepa/i.test(c||""));}
    return{name:st.name,store:matchStore(st.name,locations),col,values:[],problems:[]};});
  for(let i=hi+(sub?2:1);i<lines.length;i++){const row=lines[i];const c0=String(row[0]||"").trim();if(!/^\d{1,2}$/.test(c0))continue;const d=+c0;
    if(d<1||d>nDays)continue;const date=month+"-"+String(d).padStart(2,"0");
    blocks.forEach(b=>{if(b.col<0)return;const v=String(row[b.col]??"").trim().replace(/,/g,"");if(v==="")return;const h=Number(v);
      if(!isFinite(h)||h<0||h>24){b.problems.push("day "+d+": "+v);return;}b.values.push({date,hours:Math.round(h*100)/100});});}
  return{blocks:blocks.filter(b=>b.values.length||b.problems.length),error:null};};
function NepaSupplyTab({supply,setSupply,ready,locations,canManage,isSuper}){
  const [month,setMonth]=useState(()=>ngDate(Date.now()).slice(0,7));
  const [pick,setPick]=useState([]);   // stores shown (none picked = all)
  const [edits,setEdits]=useState({});   // "store|date" -> what was typed
  const [busy,setBusy]=useState(false);const [msg,setMsg]=useState("");
  const [paste,setPaste]=useState(null);   // {text, map:{sheet name -> store}}
  const card={background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",padding:isMob()?14:18,marginBottom:14};
  const btn2={display:"inline-flex",alignItems:"center",gap:5,padding:"7px 14px",borderRadius:8,border:"1.5px solid #E0E0E0",background:"#fff",color:"#525252",fontSize:12,fontWeight:600,cursor:"pointer"};
  const btnP={...btn2,border:"1.5px solid "+P,background:P,color:"#fff"};
  if(!ready)return(<div style={card}><div style={{fontSize:15,fontWeight:700,marginBottom:6}}>NEPA supply hours</div><div style={{fontSize:13,color:"#525252"}}>{isSuper?<>Not switched on yet. Run <code>supabase/migrations/20261117_nepa_supply.sql</code> in the Supabase SQL editor (it should end with <b>4 | 1</b>), then refresh.</>:"Not switched on yet - the Super Admin has to switch it on."}</div></div>);
  const y=+month.slice(0,4),m=+month.slice(5,7);const nDays=new Date(Date.UTC(y,m,0)).getUTCDate();
  const dates=Array.from({length:nDays},(_,i)=>month+"-"+String(i+1).padStart(2,"0"));
  const cur={};(supply||[]).forEach(x=>{if(x.date.startsWith(month))cur[x.storeLoc+"|"+x.date]=x;});
  // stores with hours this month first, then the other shops, bakeries last (the PHCN sheet has no bakeries)
  const withHours=new Set(Object.values(cur).map(x=>x.storeLoc));
  const stores=pick.length?pick:(locations||[]).map((l,i)=>[l,i]).sort((a,b)=>(withHours.has(a[0])?0:1)-(withHours.has(b[0])?0:1)||(/bakery/i.test(a[0])?1:0)-(/bakery/i.test(b[0])?1:0)||a[1]-b[1]).map(x=>x[0]);
  const valOf=k=>edits[k]!==undefined?edits[k]:(cur[k]?String(cur[k].hours):"");
  const bad=v=>{const t=String(v).trim();if(t==="")return false;const n=Number(t);return!isFinite(n)||n<0||n>24;};
  const changed=Object.keys(edits).filter(k=>{const e=String(edits[k]).trim();return e===""?!!cur[k]:(!cur[k]||Number(e)!==cur[k].hours);});
  const changedSet=new Set(changed);const badN=changed.filter(k=>bad(edits[k])).length;
  const monthLabel=new Date(Date.UTC(y,m-1,15)).toLocaleDateString("en-GB",{month:"long",year:"numeric",timeZone:"UTC"});
  const goMonth=delta=>{if(changed.length&&!confirm("You have "+changed.length+" change(s) not saved. Leave "+monthLabel+" without saving them?"))return;
    setEdits({});setMsg("");setMonth(new Date(Date.UTC(y,m-1+delta,1)).toISOString().slice(0,7));};
  const save=async()=>{if(badN){setMsg("Fix the red boxes first: hours must be between 0 and 24.");return;}
    const ups=[],dels=[];changed.forEach(k=>{const i=k.lastIndexOf("|");const t=String(edits[k]).trim();
      if(t==="")dels.push(cur[k].id);else ups.push({store_location:k.slice(0,i),date:k.slice(i+1),hours:Math.round(Number(t)*100)/100});});
    setBusy(true);setMsg("");
    try{const saved=ups.length?(await db.saveNepaSupply(ups)).map(toNS):[];if(dels.length)await db.deleteNepaSupply(dels);
      const kOf=x=>x.storeLoc+"|"+x.date;const sk=new Set(saved.map(kOf)),dk=new Set(dels);
      setSupply(prev=>[...prev.filter(x=>!dk.has(x.id)&&!sk.has(kOf(x))),...saved]);setEdits({});
      setMsg("Saved "+changed.length+" day"+(changed.length===1?"":"s")+".");}
    catch(e){setMsg("Error: "+e.message);}setBusy(false);};
  const onCellPaste=(e,di,si)=>{const t=e.clipboardData.getData("text");if(!/[\t\n]/.test(t.replace(/\s+$/,"")))return;e.preventDefault();
    const rows=t.replace(/\r/g,"").replace(/\n+$/,"").split("\n").map(r=>r.split("\t"));const next={...edits};let n=0;
    rows.forEach((r,ri)=>r.forEach((c,ci)=>{const d=dates[di+ri],st=stores[si+ci];if(!d||!st)return;const v=String(c).trim().replace(/,/g,"");if(v==="")return;next[st+"|"+d]=v;n++;}));
    setEdits(next);setMsg(n+" box"+(n===1?"":"es")+" filled from the paste - check them, then Save changes.");};
  const num=v=>{const t=String(v).trim();return t===""||bad(t)?null:Number(t);};
  const colStats=stores.map(st=>{const vs=dates.map(d=>num(valOf(st+"|"+d))).filter(v=>v!=null);return{total:vs.reduce((a,b)=>a+b,0),n:vs.length};});
  const pr=paste&&paste.text.trim()?parsePhcnPaste(paste.text,locations,month):null;
  const storeFor=b=>paste&&paste.map[b.name]!==undefined?paste.map[b.name]:b.store;
  const pasteN=pr?pr.blocks.reduce((a,b)=>a+(storeFor(b)?b.values.length:0),0):0;
  const pasteOver=pr?pr.blocks.reduce((a,b)=>{const st=storeFor(b);return a+(st?b.values.filter(v=>cur[st+"|"+v.date]&&cur[st+"|"+v.date].hours!==v.hours).length:0);},0):0;
  const applyPaste=()=>{const next={...edits};const add=new Set();
    pr.blocks.forEach(b=>{const st=storeFor(b);if(!st)return;add.add(st);b.values.forEach(v=>{next[st+"|"+v.date]=String(v.hours);});});
    setEdits(next);if(pick.length)setPick([...new Set([...pick,...add])]);setPaste(null);
    setMsg(pasteN+" day"+(pasteN===1?"":"s")+" put into the grid for "+monthLabel+" - check them, then Save changes.");};
  const sth={...th,whiteSpace:"nowrap",position:"sticky",top:0,zIndex:2,background:"#F4F4F4",padding:"8px 8px"};
  const stc={...tc,padding:"4px 6px",whiteSpace:"nowrap"};
  const navBtn={...btn2,padding:"6px 8px"};
  return(<div>
    <div style={card}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",flexWrap:"wrap",gap:10}}>
        <div><div style={{fontSize:15,fontWeight:700}}>NEPA supply hours</div>
          <div style={{fontSize:12,color:"#6F6F6F",marginTop:4,maxWidth:620,lineHeight:1.5}}>The hours PHCN (NEPA) says it supplied each store, day by day, from Internal Control's PHCN analysis. Reports → NEPA vs Generator sets them beside the hours each store recorded and its generator hours.{canManage?" Type in the boxes, or paste: a block copied from Excel into a box fills down and to the right.":""}</div></div>
        <div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"}}>
          <button onClick={()=>goMonth(-1)} style={navBtn} title="Previous month"><ChevronLeft size={14}/></button><b style={{fontSize:13,minWidth:120,textAlign:"center"}}>{monthLabel}</b><button onClick={()=>goMonth(1)} style={navBtn} title="Next month"><ChevronRight size={14}/></button>
          <span style={{fontSize:12,color:"#6F6F6F"}}>Stores:</span><StoreMultiSelect stores={locations||[]} value={pick} onChange={setPick}/>
          {canManage&&<button onClick={()=>setPaste({text:"",map:{}})} style={btn2}><Upload size={13}/> Paste the PHCN sheet</button>}
        </div></div>
      {msg&&<div style={{marginTop:10,fontSize:12,fontWeight:600,color:/^(Error|Fix)/.test(msg)?"#DA1E28":"#24A148"}}>{msg}</div>}
    </div>
    <div style={{...card,padding:0,overflow:"auto",maxHeight:"70vh"}}>
      <table style={{borderCollapse:"collapse",fontSize:12}}>
        <thead><tr><th style={{...sth,left:0,zIndex:3}}>Day</th>{stores.map(st=>(<th key={st} style={sth}>{st}</th>))}</tr></thead>
        <tbody>{dates.map((d,di)=>(<tr key={d}><td style={{...stc,position:"sticky",left:0,background:"#fff",fontWeight:600,zIndex:1,padding:"4px 10px"}}>{fmtDayLabel(d)}</td>
          {stores.map((st,si)=>{const k=st+"|"+d;const v=valOf(k);const ch=changedSet.has(k);return(<td key={st} style={stc}>{canManage
            ?<input value={v} onChange={e=>setEdits({...edits,[k]:e.target.value})} onPaste={e=>onCellPaste(e,di,si)} inputMode="decimal" aria-label={st+" "+d}
              style={{width:58,padding:"5px 6px",borderRadius:6,border:"1.5px solid "+(bad(v)?"#DA1E28":ch?"#F1C21B":"#E0E0E0"),background:ch?"#FFF8E1":"#fff",fontSize:12,textAlign:"right",fontFamily:"inherit",outline:"none"}}/>
            :<span style={{display:"block",textAlign:"right",minWidth:44}}>{v||"-"}</span>}</td>);})}</tr>))}
          <tr><td style={{...stc,position:"sticky",left:0,background:"#F4F4F4",fontWeight:700,padding:"6px 10px"}}>Total</td>{colStats.map((c,i)=>(<td key={i} style={{...stc,background:"#F4F4F4",textAlign:"right",fontWeight:700}}>{c.n?(Math.round(c.total*10)/10).toLocaleString():"-"}</td>))}</tr>
          <tr><td style={{...stc,position:"sticky",left:0,background:"#F4F4F4",fontWeight:700,padding:"6px 10px"}}>Average a day</td>{colStats.map((c,i)=>(<td key={i} style={{...stc,background:"#F4F4F4",textAlign:"right"}}>{c.n?(c.total/c.n).toFixed(1):"-"}</td>))}</tr>
        </tbody></table></div>
    {canManage&&changed.length>0&&<div style={{position:"sticky",bottom:10,display:"flex",gap:8,justifyContent:"flex-end",alignItems:"center",flexWrap:"wrap",background:"#fff",border:"1px solid #E8ECF1",borderRadius:12,padding:"10px 14px",boxShadow:"0 4px 16px rgba(0,0,0,.08)"}}>
      <span style={{fontSize:12,color:badN?"#DA1E28":"#525252",marginRight:"auto"}}>{changed.length} change{changed.length===1?"":"s"} not saved yet{badN?" - "+badN+" not between 0 and 24":""}</span>
      <button onClick={()=>{setEdits({});setMsg("");}} style={btn2}>Undo changes</button>
      <button disabled={busy} onClick={save} style={{...btnP,opacity:busy?0.6:1}}><Save size={13}/> {busy?"Saving...":"Save changes"}</button></div>}
    {paste&&<Modal title="Paste the PHCN analysis sheet" onClose={()=>setPaste(null)}>
      <div style={{fontSize:12,color:"#525252",lineHeight:1.5,marginBottom:8}}>In Excel, select from the row with the store names down to the last day (include the day numbers on the left), copy, and paste below. Only the <b>PHCN HRS</b> column under each store is taken. The days go into <b>{monthLabel}</b>. If that's the wrong month, close this and change the month first.</div>
      <textarea value={paste.text} onChange={e=>setPaste({...paste,text:e.target.value})} rows={5} placeholder="Paste here" style={{...inp,fontFamily:"monospace",fontSize:11}}/>
      {pr&&(pr.error?<div style={{color:"#DA1E28",fontSize:12,marginTop:8}}>{pr.error}</div>:<div style={{marginTop:10}}>
        <div style={{overflow:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}><thead><tr style={{background:"#F4F4F4"}}>{["In the sheet","FleetPro store","Days","Total hours","Not taken"].map(h=>(<th key={h} style={{...th,padding:"6px 8px"}}>{h}</th>))}</tr></thead><tbody>
          {pr.blocks.map(b=>{const st=storeFor(b);return(<tr key={b.name+b.col}><td style={{...tc,padding:"6px 8px",fontWeight:600}}>{b.name}</td>
            <td style={{...tc,padding:"4px 8px"}}><select value={st||""} onChange={e=>setPaste({...paste,map:{...paste.map,[b.name]:e.target.value||null}})} style={{...inp,padding:"5px 8px",fontSize:12,color:st?"#161616":"#DA1E28"}}><option value="">-- leave out --</option>{(locations||[]).map(l=>(<option key={l} value={l}>{l}</option>))}</select></td>
            <td style={{...tc,padding:"6px 8px"}}>{b.values.length}</td><td style={{...tc,padding:"6px 8px"}}>{(Math.round(b.values.reduce((a,v)=>a+v.hours,0)*10)/10).toLocaleString()}</td>
            <td style={{...tc,padding:"6px 8px",color:b.problems.length?"#DA1E28":"#8D8D8D",whiteSpace:"normal"}}>{b.problems.length?b.problems.join(", ")+" (not between 0 and 24)":"-"}</td></tr>);})}
        </tbody></table></div>
        {pasteOver>0&&<div style={{fontSize:12,color:"#B45309",marginTop:6}}>{pasteOver} of these days already have different hours saved - they will be replaced when you save.</div>}
        <div style={{display:"flex",justifyContent:"flex-end",gap:8,marginTop:12}}><button onClick={()=>setPaste(null)} style={btn2}>Cancel</button><button disabled={!pasteN} onClick={applyPaste} style={{...btnP,opacity:pasteN?1:0.5}}>Put {pasteN} day{pasteN===1?"":"s"} into the grid</button></div>
      </div>)}
    </Modal>}
  </div>);
}
function DailyStockTab({checks,setChecks,loads,setLoads,losses,depotReady,purchases,deliveries,readings,transfers,generators,baselines,locations,canManage,isSuper,seeHistory}){
  const todayStr=ngDate(Date.now());
  const yesterdayStr=ngDate(Date.now()-864e5);
  const card={background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",padding:isMob()?14:18,marginBottom:14};
  const btn=(bg,fg,border)=>({padding:"8px 14px",borderRadius:9,border:border||"none",background:bg,color:fg||"#fff",fontSize:12,fontWeight:600,cursor:"pointer"});
  const L=v=>v==null?"-":Math.round(v).toLocaleString()+" L";
  const ledger=depotLedger({checks,loads,purchases,deliveries,losses,today:todayStr});
  const lock=stockLock(checks);
  // changes made after a count to what it covers (from the change history: Super Admin and Audit)
  const [audit,setAudit]=useState([]);
  useEffect(()=>{if(!seeHistory||!ledger.start)return;let live=true;
    db.getStockAudit(ledger.start+"T00:00:00+01:00").then(r=>{if(live)setAudit(r);}).catch(e=>console.warn("Stock change history:",e?.message));
    return()=>{live=false;};},[seeHistory,ledger.start,checks,loads,purchases,deliveries]);
  const afterCount=useMemo(()=>changesAfterCounts(audit,checks),[audit,checks]);
  const changedCount=(tank,date)=>afterCount.filter(c=>c.counts.some(k=>k.tank===tank&&k.date===date)).length;
  const countLabel=k=>(k.tank==="main"?"main tank count of ":"diesel tanker check of ")+fmtDayLabel(k.date);
  const [modal,setModal]=useState(null);   // {kind:"main"|"tanker"|"load", date, litres, sub, notes, photo, preview}
  const [busy,setBusy]=useState(false);
  const [msg,setMsg]=useState("");
  const [day,setDay]=useState(()=>(readings||[]).some(r=>r.date===todayStr)?todayStr:yesterdayStr);
  // stock sheet range (Nigerian dates); default the last 14 days
  const [from,setFrom]=useState(()=>ngDate(Date.now()-13*864e5));
  const [to,setTo]=useState(todayStr);
  const preset=(v)=>{setTo(todayStr);setFrom(v==="all"?(ledger.start||todayStr):v==="m"?todayStr.slice(0,8)+"01":ngDate(Date.now()-(v-1)*864e5));};

  // ---- status words for a difference
  const diffWord=(diff,tol)=>diff==null?null:Math.abs(diff)<=tol?{t:"Matches",c:"#24A148",bg:"#DEFBE6"}:diff<0?{t:Math.abs(diff).toLocaleString()+" L missing",c:"#DA1E28",bg:"#FFF1F1"}:{t:diff.toLocaleString()+" L more than the books",c:"#DA1E28",bg:"#FFF1F1"};
  const pill=(w)=>w?<span style={{fontSize:11,fontWeight:700,padding:"2px 8px",borderRadius:10,background:w.bg,color:w.c,whiteSpace:"nowrap"}}>{w.t}</span>:<span style={{color:"#A8A8A8"}}>-</span>;

  // ---- latest checks. A tank's card says when it was last counted and what that count found, in
  // grey: every count is already inside the one bottom line (netVar, "All our diesel"), so a red
  // "missing" here read as a second, separate shortfall (Makinde 2026-11-24: "420 L missing on one
  // end, 124 L on another, 33 L extra"). Not counted for over a week = an amber nudge.
  const daysSince=d=>Math.round((new Date(todayStr+"T12:00:00Z")-new Date(d+"T12:00:00Z"))/864e5);
  const lastCountSub=(verb,date,litres,diff)=>{const n=daysSince(date);
    return(<>{verb} {fmtDayLabel(date)}: {L(litres)}<span style={{color:"#8D8D8D"}}>{diff?" - "+Math.abs(diff).toLocaleString()+" L "+(diff<0?"under":"over")+" the books that day":" - matched the books"}</span>
      {n>7&&<div style={{marginTop:4}}>{pill({t:"Not counted for "+n+" days",c:"#B45309",bg:"#FFF8E1"})}</div>}</>);};
  const lastMainRow=[...ledger.days].reverse().find(r=>r.mainCheck);
  const lastTankRow=[...ledger.days].reverse().find(r=>r.tankerCheck);
  // ---- store tanks right now: each tank's latest level
  const latestLevel={};(readings||[]).forEach(r=>{if(r.dieselLevelActual==null)return;const p=latestLevel[r.generatorId];if(!p||r.date>p.date)latestLevel[r.generatorId]=r;});
  const storeNow=Object.values(latestLevel).reduce((s,r)=>s+r.dieselLevelActual,0);
  const storeNames=(locations||[]).filter(l=>(generators||[]).some(g=>g.loc===l));
  const sheet=storeStockDay({readings,transfers,distributions:deliveries,generators,baselines,stores:storeNames,date:day});
  const noteOf=r=>{const bad=r.over!=null&&r.over>Math.max(25,0.2*r.expected);const notAcc=r.sent-r.received;
    return r.logged===0?"No reading":r.noOpening?"First reading":r.estimated?"Tank level not typed - closing estimated":notAcc>0?Math.round(notAcc).toLocaleString()+" L sent, not accepted":bad?"Used more than it should":r.since?"Covers days since "+fmtDayLabel(r.since):"";};
  const exportStores=()=>downloadCsv(`diesel-stock-stores_${day}.csv`,
    ["Date","Store","Opening","Received","Moved out","Used","Closing","Should have used","Difference","Sent by admin","Note"],
    sheet.map(r=>[day,r.store,r.known?Math.round(r.opening):"",Math.round(r.received),Math.round(r.movedOut),r.logged?Math.round(r.used):"",r.known||r.logged?Math.round(r.closing):"",r.expected||"",r.over??"",Math.round(r.sent)||"",noteOf(r)]));
  const tot=sheet.reduce((a,r)=>({opening:a.opening+r.opening,received:a.received+r.received,movedOut:a.movedOut+r.movedOut,used:a.used+r.used,closing:a.closing+r.closing,expected:a.expected+r.expected,sent:a.sent+r.sent}),{opening:0,received:0,movedOut:0,used:0,closing:0,expected:0,sent:0});

  // ---- forms
  const openModal=(kind)=>{setMsg("");const date=todayStr;const ex=kind==="load"?null:(checks||[]).find(c=>c.tank===kind&&c.date===date);
    setModal({kind,date,litres:ex?String(ex.litres):"",sub:"load",notes:ex?ex.notes:"",photo:null,preview:ex?ex.photoUrl:"",existingId:ex?ex.id:null});};
  const openEditLoad=(x)=>{setMsg("");setModal({kind:"load",date:x.date,litres:String(x.litres),sub:x.kind||"load",notes:x.notes||"",photo:null,preview:"",existingId:null,loadId:x.id});};
  const setDate=(date)=>{if(modal.kind==="load"){setModal({...modal,date});return;}const ex=(checks||[]).find(c=>c.tank===modal.kind&&c.date===date);
    setModal({...modal,date,litres:ex?String(ex.litres):"",notes:ex?ex.notes:"",preview:ex?ex.photoUrl:"",photo:null,existingId:ex?ex.id:null});};
  // what the ledger expects on the modal's morning (ignoring a reading already saved for that day)
  const expectedFor=(kind,date)=>{const l=depotLedger({checks:(checks||[]).filter(c=>!(c.tank===kind&&c.date===date)),loads,purchases,deliveries,losses,today:date});const row=l.days.find(r=>r.date===date);return row?(kind==="main"?row.mainExpected:row.tankerExpected):null;}; // main: that morning; tanker: end of that day
  const save=async()=>{
    const m=modal;const litres=parseFloat(m.litres);
    if(!m.date){setMsg("Choose the date.");return;}
    if(isNaN(litres)||litres<0||(m.kind==="load"&&litres<=0)){setMsg("Enter the litres.");return;}
    if(m.kind==="main"&&litres>35000&&!confirm(`${litres.toLocaleString()} L is more than the main tank's gauge goes up to (33,000 L). Save anyway?`))return;
    // a loading can't take more than the main tank has on the books (2026-11-24: 55,000 typed for 5,500 put the main tank at -44,500)
    if(m.kind==="load"&&m.sub==="load"){const l=depotLedger({checks,loads:(loads||[]).filter(x=>x.id!==m.loadId),purchases,deliveries,losses,today:m.date>todayStr?m.date:todayStr});
      if(l.start&&m.date>=l.start){let min=null;for(const r of l.days){if(r.date<m.date)continue;if(r.date>m.date&&r.mainCheck)break;min=min==null?r.mainEnd:Math.min(min,r.mainEnd);}
        if(min!=null&&litres>Math.max(0,min)&&!confirm(`The main tank only has ${L(Math.max(0,min))} on the books${min!==l.days.find(r=>r.date===m.date)?.mainEnd?" (at its lowest after "+fmtDayLabel(m.date)+")":" on "+fmtDayLabel(m.date)}. Loading ${litres.toLocaleString()} L would take it below nothing (${L(min-litres)}).\n\nIs the figure right? For example 5,500 typed as 55,000. If a purchase into the main tank is missing, log it first.\n\nSave anyway?`))return;}}
    setBusy(true);setMsg("");
    try{
      if(m.kind==="load"){
        if(m.loadId){const saved=await db.updateTankerLoad(m.loadId,{date:m.date,kind:m.sub,litres,notes:m.notes||""});setLoads(prev=>prev.map(y=>y.id===m.loadId?toTL(saved):y));}
        else{const saved=await db.addTankerLoad({date:m.date,kind:m.sub,litres,notes:m.notes||""});setLoads(prev=>[...prev,toTL(saved)]);}
      }else{
        let photoUrl=m.preview&&!m.photo?m.preview:"";
        if(m.photo){const up=await uploadMeterPhoto(m.photo,m.kind==="main"?"main-tank":"tanker","depot");if(up.error&&!confirmWithoutPhoto("gauge photo",up.error)){setBusy(false);return;}photoUrl=up.url||"";}
        const body={tank:m.kind,date:m.date,litres,photo_url:photoUrl,notes:m.notes||""};
        if(m.existingId){const saved=await db.updateStockCheck(m.existingId,body);setChecks(prev=>prev.map(c=>c.id===m.existingId?toSC(saved):c));}
        else{const saved=await db.addStockCheck(body);setChecks(prev=>[...prev,toSC(saved)]);}
      }
      setModal(null);
    }catch(e){setMsg(e.message||String(e));}
    setBusy(false);
  };
  const delEntry=async(kind,x)=>{
    if(!confirm("Delete this entry ("+(kind==="load"?(x.kind==="return"?"returned ":"loaded ")+x.litres.toLocaleString()+" L":(x.tank==="main"?"main tank ":"diesel tanker ")+x.litres.toLocaleString()+" L")+" on "+fmtDayLabel(x.date)+")?"))return;
    try{if(kind==="load"){await db.deleteTankerLoad(x.id);setLoads(prev=>prev.filter(y=>y.id!==x.id));}else{await db.deleteStockCheck(x.id);setChecks(prev=>prev.filter(y=>y.id!==x.id));}}
    catch(e){alert(e.message||String(e));}
  };

  // ---- the main tank + tanker stock sheet for the chosen range (oldest first).
  // Books: opening + in - out - accepted losses = closing, and a closing is
  // always the next opening. "Counted" (main tank, morning; tanker, end of day)
  // is compared with the books -- the variance.
  const sheetRows=ledger.days.filter(r=>r.date>=from&&r.date<=to);
  const sumOf=k=>sheetRows.reduce((a,r)=>a+(r[k]||0),0);
  const netIn=r=>r.loaded-r.returned;
  const anyLoss=false;   // losses no longer move stock (they sign a variance off) -- shown in the notes
  const anyTB=sheetRows.some(r=>r.boughtTanker);   // diesel bought straight into the diesel tanker in this range
  const lastCountIn=[...sheetRows].reverse().find(r=>r.mainCheck),lastCheckIn=[...sheetRows].reverse().find(r=>r.tankerCheck);
  const mainReads=sheetRows.filter(r=>r.mainCheck).length,tankReads=sheetRows.filter(r=>r.tankerCheck).length;
  const notesOn=d=>[...(checks||[]).filter(c=>c.date===d&&c.notes).map(c=>(c.tank==="main"?"Main tank: ":"Diesel tanker: ")+c.notes),...(loads||[]).filter(l=>l.date===d&&l.notes).map(l=>(l.kind==="return"?"Poured back: ":"Loading: ")+l.notes),...(losses||[]).filter(l=>l.date===d).map(l=>"Loss accepted ("+(l.location==="tanker"?"diesel tanker":"main tank")+", "+l.litres+" L): "+l.reason)].join("; ");
  const exportMain=()=>{
    const f0=sheetRows[0]?.date||from,f1=sheetRows[sheetRows.length-1]?.date||to;   // the days actually covered
    const head=["Date","Main tank opening","Main tank should be (books, before the count)","Bought into main tank","Into diesel tanker","Poured back","Main tank closing","Main tank counted (morning)","Main tank variance","Diesel tanker opening","Loaded into diesel tanker","Bought into diesel tanker","Delivered to stores","Diesel tanker closing","Diesel tanker should be (books, before the check)","Diesel tanker counted (end of day)","Diesel tanker variance","Notes"];
    const body=sheetRows.map(r=>[r.date,r.mainOpen,r.mainCheck?r.mainBooks:"",r.bought,netIn(r),r.returned||"",r.mainEnd,r.mainCheck?r.mainCheck.litres:"",r.mainDiff??"",r.tankerOpen,netIn(r),r.boughtTanker||"",r.delivered,r.tankerEnd,r.tankerCheck?r.tankerBooks:"",r.tankerCheck?r.tankerCheck.litres:"",r.tankerDiff??"",notesOn(r.date)]);
    if(sheetRows.length)body.push(["Period "+f0+" to "+f1,sheetRows[0].mainOpen,"",sumOf("bought"),sumOf("loaded")-sumOf("returned"),sumOf("returned")||"",sheetRows[sheetRows.length-1].mainEnd,mainReads+" count"+(mainReads===1?"":"s"),mainReads?sumOf("mainDiff"):"",sheetRows[0].tankerOpen,sumOf("loaded")-sumOf("returned"),sumOf("boughtTanker")||"",sumOf("delivered"),sheetRows[sheetRows.length-1].tankerEnd,"",tankReads+" check"+(tankReads===1?"":"s"),tankReads?sumOf("tankerDiff"):"","Variance = all the counts in the period. Not yet explained since tracking started (main tank + diesel tanker): "+ledger.netVar+" L"]);
    downloadCsv(`diesel-stock-main-tank-and-diesel-tanker_${f0}_to_${f1}.csv`,head,body);
  };
  const recent=[...(checks||[]).map(c=>({k:"check",x:c})),...(loads||[]).map(l=>({k:"load",x:l}))].sort((a,b)=>b.x.date.localeCompare(a.x.date)||String(b.x.createdAt).localeCompare(String(a.x.createdAt))).slice(0,15);

  return(<div>
    {!depotReady&&<div style={{padding:"10px 14px",borderRadius:8,background:"#FFF8E1",border:"1px solid #FFE082",color:"#7A4F00",fontSize:12,marginBottom:14}}>The main tank and diesel tanker log needs a one-time database update: run <b>supabase/migrations/20261007_depot_stock.sql</b> in the Supabase SQL editor. The store stock sheet below already works.</div>}

    {depotReady&&<>
    <div style={{display:"grid",gridTemplateColumns:isMob()?"1fr 1fr":"repeat(4,1fr)",gap:12,marginBottom:14}}>
      <Kpi icon={Package} label="Main tank" value={L(ledger.mainNow)} sub={lastMainRow?lastCountSub("Counted",lastMainRow.date,lastMainRow.mainCheck.litres,lastMainRow.mainDiff):"No reading yet"} accent={ledger.mainNow<0?"#DA1E28":undefined}/>
      <Kpi icon={Truck} label="In the diesel tanker" value={L(ledger.tankerNow)} sub={lastTankRow?lastCountSub("Checked",lastTankRow.date,lastTankRow.tankerCheck.litres,lastTankRow.tankerDiff):"Loaded and bought in, minus delivered (never checked)"} accent={ledger.tankerNow<0?"#DA1E28":undefined}/>
      <Kpi icon={Fuel} label="In store tanks" value={L(storeNow)} sub="Each tank's latest reading"/>
      <Kpi icon={Droplet} label="All our diesel" value={L((ledger.mainNow||0)+(ledger.tankerNow||0)+storeNow)} sub={<>Main tank + diesel tanker + stores{ledger.counts.length>0&&<div style={{marginTop:4}} title="Every main tank count and diesel tanker check since tracking started, added together">{pill(ledger.netVar<0?{t:"Counts: "+Math.abs(ledger.netVar).toLocaleString()+" L missing",c:"#DA1E28",bg:"#FFF1F1"}:ledger.netVar>0?{t:"Counts: "+ledger.netVar.toLocaleString()+" L more than the books",c:"#B45309",bg:"#FFF8E1"}:{t:"Counts match the books",c:"#24A148",bg:"#DEFBE6"})}</div>}</>}/>
    </div>

    <div style={card}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:10,flexWrap:"wrap",marginBottom:10}}>
        <div><h3 style={{fontSize:15,fontWeight:700,margin:0}}>Main tank and diesel tanker stock sheet</h3>
          <div style={{fontSize:11,color:"#8D8D8D",marginTop:2,maxWidth:620}}>Read the main tank's gauge every morning before any loading, and check the diesel tanker at the end of a delivery day. A count becomes the stock: the main tank's reading is that day's opening, a diesel tanker check is that day's closing, and the next days roll on from it. What the books expected is shown as "should be", and the difference stays red under "Not yet explained" until the Super Admin accepts it.{ledger.start&&<> Tracking started {fmtDayLabel(ledger.start)}, with the diesel tanker taken as empty. A diesel tanker check is what is left at the end of that day, after loading and deliveries.</>}</div></div>
        {canManage&&<div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
          <button onClick={()=>openModal("main")} style={btn(P)}>Record main tank reading</button>
          <button onClick={()=>openModal("load")} style={btn("#D0E2FF",P,"1.5px solid "+P)}>Load diesel tanker</button>
          <button onClick={()=>openModal("tanker")} style={btn("#fff","#525252","1.5px solid #E0E0E0")}>Check diesel tanker</button>
        </div>}
      </div>
      {!ledger.start?<div style={{padding:24,textAlign:"center",color:"#8D8D8D",fontSize:13}}>Nothing yet. Record this morning's main tank reading to start.</div>
      :<>
      <div style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap",marginBottom:10}}>
        <span style={{fontSize:12,fontWeight:600,color:"#525252"}}>From</span><input type="date" value={from} max={to} onChange={e=>setFrom(e.target.value||ledger.start)} style={{...inp,width:160,padding:"6px 10px"}}/>
        <span style={{fontSize:12,fontWeight:600,color:"#525252"}}>to</span><input type="date" value={to} min={from} max={todayStr} onChange={e=>setTo(e.target.value||todayStr)} style={{...inp,width:160,padding:"6px 10px"}}/>
        {[["Last 7 days",7],["Last 30 days",30],["This month","m"],["All","all"]].map(([t,v])=>(<button key={t} onClick={()=>preset(v)} style={btn("#fff","#525252","1.5px solid #E0E0E0")}>{t}</button>))}
        <div style={{flex:1}}/>
        <button onClick={exportMain} disabled={!sheetRows.length} style={btn("#fff",P,"1.5px solid "+P)}>Export to Excel</button>
      </div>
      <div style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",minWidth:1150}}>
        <thead>
          <tr style={{background:"#E8ECF1"}}><th style={th}></th><th colSpan={anyLoss?7:6} style={{...th,textAlign:"center",borderLeft:"3px solid #fff"}}>MAIN TANK</th><th colSpan={(anyLoss?7:6)+(anyTB?1:0)} style={{...th,textAlign:"center",borderLeft:"3px solid #fff"}}>DIESEL TANKER</th></tr>
          <tr style={{background:"#F4F4F4"}}>{["Date","Opening","+ Bought","- Into diesel tanker",...(anyLoss?["- Loss accepted"]:[]),"= Closing","Counted","Variance","Opening","+ Loaded",...(anyTB?["+ Bought"]:[]),"- To stores",...(anyLoss?["- Loss accepted"]:[]),"= Closing","Counted","Variance"].map((h,i)=>(<th key={h+i} style={{...th,whiteSpace:"nowrap",borderLeft:i===1||i===(anyLoss?8:7)?"3px solid #fff":undefined}}>{h}</th>))}</tr>
        </thead>
        <tbody>{sheetRows.map(r=>{const into=netIn(r);const bad=(r.mainDiff!=null&&r.mainDiff!==0)||(r.tankerDiff!=null&&r.tankerDiff!==0);return(<tr key={r.date} style={{background:bad?"#FFF8F8":"transparent"}}>
          <td style={{...tc,whiteSpace:"nowrap",fontWeight:600}}>{fmtDayLabel(r.date)}</td>
          <td style={{...tc,borderLeft:"3px solid #F4F4F4"}}>{r.mainCheck?<b>{L(r.mainOpen)}</b>:L(r.mainOpen)}{r.mainCheck&&r.mainDiff?<div title="What the books expected before this count" style={{fontSize:10,color:"#8D8D8D",whiteSpace:"nowrap"}}>should be {L(r.mainBooks)}</div>:null}</td>
          <td style={tc}>{r.bought?L(r.bought):"-"}</td>
          <td style={tc}>{into?L(into):"-"}{r.returned?<div style={{fontSize:10,color:"#8D8D8D"}}>{L(r.returned)} poured back</div>:null}</td>
          {anyLoss&&<td style={{...tc,color:"#B45309"}}>{r.lostMain?L(r.lostMain):"-"}</td>}
          <td style={{...tc,fontWeight:700}}>{L(r.mainEnd)}</td>
          <td style={tc}>{r.mainCheck?<b>{L(r.mainCheck.litres)}</b>:<span style={{color:"#A8A8A8"}}>not counted</span>}{r.mainCheck?.photoUrl&&<a href={r.mainCheck.photoUrl} target="_blank" rel="noreferrer" style={{marginLeft:6,fontSize:11,color:P}}>photo</a>}{r.mainCheck&&changedCount("main",r.date)>0&&<div style={{fontSize:10,fontWeight:700,color:"#B45309",whiteSpace:"nowrap"}}>changed after count</div>}</td>
          <td style={tc}>{r.mainCheck?pill(diffWord(r.mainDiff,MAIN_TOL_L)):<span style={{color:"#A8A8A8"}}>-</span>}</td>
          <td style={{...tc,borderLeft:"3px solid #F4F4F4"}}>{L(r.tankerOpen)}</td>
          <td style={tc}>{into?L(into):"-"}</td>
          {anyTB&&<td style={tc} title="Bought straight into the diesel tanker">{r.boughtTanker?L(r.boughtTanker):"-"}</td>}
          <td style={tc}>{r.delivered?L(r.delivered):"-"}</td>
          {anyLoss&&<td style={{...tc,color:"#B45309"}}>{r.lostTanker?L(r.lostTanker):"-"}</td>}
          <td style={{...tc,fontWeight:700,color:r.tankerEnd<0?"#DA1E28":"#161616"}}>{L(r.tankerEnd)}{r.tankerCheck&&r.tankerDiff?<div title="What the books expected before this check" style={{fontSize:10,color:"#8D8D8D",fontWeight:400,whiteSpace:"nowrap"}}>should be {L(r.tankerBooks)}</div>:null}</td>
          <td style={tc}>{r.tankerCheck?<b>{L(r.tankerCheck.litres)}</b>:<span style={{color:"#A8A8A8"}}>not checked</span>}{r.tankerCheck&&changedCount("tanker",r.date)>0&&<div style={{fontSize:10,fontWeight:700,color:"#B45309",whiteSpace:"nowrap"}}>changed after count</div>}</td>
          <td style={tc}>{r.tankerCheck?pill(diffWord(r.tankerDiff,TANKER_TOL_L)):<span style={{color:"#A8A8A8"}}>-</span>}</td>
        </tr>);})}</tbody>
        {sheetRows.length>1&&<tfoot><tr style={{background:"#F4F4F4",fontWeight:700}}>
          <td style={{...tc,whiteSpace:"nowrap"}}>Whole period</td>
          <td style={{...tc,borderLeft:"3px solid #fff"}}>{L(sheetRows[0].mainOpen)}</td><td style={tc}>{L(sumOf("bought"))}</td><td style={tc}>{L(sumOf("loaded")-sumOf("returned"))}</td>{anyLoss&&<td style={tc}>{L(sumOf("lostMain"))}</td>}<td style={tc}>{L(sheetRows[sheetRows.length-1].mainEnd)}</td>
          <td style={{...tc,fontWeight:400,fontSize:12}}>{mainReads} count{mainReads===1?"":"s"}</td><td style={tc}>{mainReads?pill(diffWord(sumOf("mainDiff"),MAIN_TOL_L)):"-"}</td>
          <td style={{...tc,borderLeft:"3px solid #fff"}}>{L(sheetRows[0].tankerOpen)}</td><td style={tc}>{L(sumOf("loaded")-sumOf("returned"))}</td>{anyTB&&<td style={tc}>{L(sumOf("boughtTanker"))}</td>}<td style={tc}>{L(sumOf("delivered"))}</td>{anyLoss&&<td style={tc}>{L(sumOf("lostTanker"))}</td>}<td style={tc}>{L(sheetRows[sheetRows.length-1].tankerEnd)}</td>
          <td style={{...tc,fontWeight:400,fontSize:12}}>{tankReads} check{tankReads===1?"":"s"}</td><td style={tc}>{tankReads?pill(diffWord(sumOf("tankerDiff"),TANKER_TOL_L)):"-"}</td>
        </tr></tfoot>}
      </table></div>
      {sheetRows.length===0&&<div style={{padding:16,textAlign:"center",color:"#8D8D8D",fontSize:13}}>No days in this range. Tracking started {fmtDayLabel(ledger.start)}.</div>}
      <div style={{fontSize:11,color:"#8D8D8D",marginTop:8}}>Each closing is the next day's opening. "Counted" is the gauge reading (main tank, morning: it becomes the opening) or the diesel tanker check (end of day: it becomes the closing); the variance is counted minus "should be". Purchases delivered straight to stores are not counted here; purchases pumped straight into the diesel tanker are its "+ Bought". The whole-period variance adds up all the counts in the period.</div>
      {ledger.counts.some(c=>c.diff)&&<div style={{marginTop:8,padding:"8px 12px",borderRadius:8,background:ledger.netVar<0?"#FFF1F1":ledger.netVar>0?"#FFF8E1":"#F4F4F4",color:ledger.netVar<0?"#A2191F":ledger.netVar>0?"#7A4F00":"#525252",fontSize:12}}>
        <b>Not yet explained</b> (main tank + diesel tanker, since tracking started): {ledger.netVar<0?<b>{Math.abs(ledger.netVar).toLocaleString()} L missing</b>:ledger.netVar>0?<b>{ledger.netVar.toLocaleString()} L more than the books</b>:<b>nothing</b>}
        {" "}= {ledger.counts.filter(c=>c.diff).map(c=>(c.tank==="main"?"main tank ":"diesel tanker ")+fmtDayLabel(c.date)+" "+(c.diff<0?"-":"+")+Math.abs(c.diff).toLocaleString()).join(", ")} L{ledger.accepted?<>, accepted as a loss +{ledger.accepted.toLocaleString()} L</>:null}. This is the one figure that counts: each tank's own counts are already in it.
      </div>}
      <div style={{fontSize:11,color:"#525252",marginTop:6,display:"flex",gap:5,alignItems:"flex-start"}}><Lock size={12} style={{flexShrink:0,marginTop:1}}/><span>Counted days are locked: once a count is recorded, only the Super Admin can change it, or the purchases, diesel tanker loadings and deliveries it already covers. Record the day's purchases, loadings and deliveries before the next count.</span></div>
      {seeHistory&&afterCount.length>0&&<div style={{marginTop:12,padding:"10px 14px",borderRadius:8,background:"#FFF8E1",border:"1px solid #FFE082"}}>
        <div style={{fontSize:13,fontWeight:700,color:"#7A4F00"}}>Changed after the count ({afterCount.length})</div>
        <div style={{fontSize:11,color:"#7A4F00",marginBottom:6}}>These records were added, changed or deleted after a count that depends on them had been recorded, so they moved the books for a day that was already counted. From the change history - only you see this.</div>
        {afterCount.slice(0,30).map((c,i)=>(<div key={i} style={{fontSize:12,padding:"6px 0",borderTop:"1px solid #FFE082"}}>
          <b>{c.text}</b>
          <div style={{fontSize:11,color:"#525252"}}>{fmtDayLabel(ngDate(c.at))} {fmtClock(c.at)} - {c.who}{c.role&&c.role!=="backend"?" ("+c.role+")":""} - affects the {c.counts.map(countLabel).join(", ")}</div>
          {c.note&&<div style={{fontSize:11,color:"#8D8D8D"}}>{c.note}</div>}
        </div>))}
      </div>}
      {ledger.mainNow<0&&<div style={{marginTop:10,padding:"8px 12px",borderRadius:8,background:"#FFF1F1",color:"#A2191F",fontSize:12}}>The main tank shows less than nothing: more was loaded into the diesel tanker than the main tank had on the books. Check the latest loadings under Recent entries (a figure typed with an extra 0?) or log a purchase that is missing.</div>}
      {ledger.tankerNow<0&&<div style={{marginTop:10,padding:"8px 12px",borderRadius:8,background:"#FFF1F1",color:"#A2191F",fontSize:12}}>The diesel tanker shows less than nothing: more was delivered to stores than was recorded as loaded or bought into it. A loading or purchase is probably missing.</div>}
      </>}
      {recent.length>0&&<details style={{marginTop:12}}><summary style={{fontSize:12,fontWeight:600,color:"#525252",cursor:"pointer"}}>Recent entries ({recent.length})</summary>
        <div style={{marginTop:8}}>{recent.map(({k,x})=>(<div key={k+x.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8,padding:"6px 0",borderBottom:"1px solid #F4F4F4",fontSize:12}}>
          <div><b>{fmtDayLabel(x.date)}</b> - {k==="load"?(x.kind==="return"?"poured back into main tank":"loaded into diesel tanker"):(x.tank==="main"?"main tank read":"diesel tanker checked")}: {x.litres.toLocaleString()} L{x.notes?<span style={{color:"#8D8D8D"}}> ({x.notes})</span>:null}</div>
          {canManage&&(isSuper||(k==="load"&&!lock.load(x))?<span style={{display:"inline-flex",gap:6}}>{k==="load"&&<button onClick={()=>openEditLoad(x)} style={btn("#fff",P,"1.5px solid #E0E0E0")}>Change</button>}<button onClick={()=>delEntry(k==="load"?"load":"check",x)} style={btn("#fff","#DA1E28","1.5px solid #E0E0E0")}>Delete</button></span>:<span title={lock.why} style={{display:"inline-flex",alignItems:"center",gap:3,fontSize:10,fontWeight:700,color:"#8D8D8D"}}><Lock size={11}/>Counted</span>)}
        </div>))}</div></details>}
    </div>
    </>}

    {(()=>{const direct=(purchases||[]).filter(p=>p.destination==="direct").sort((a,b)=>b.date.localeCompare(a.date)).slice(0,20);if(!direct.length)return null;
      return(<div style={card}>
        <h3 style={{fontSize:15,fontWeight:700,margin:0}}>Bought straight to stores</h3>
        <div style={{fontSize:11,color:"#8D8D8D",marginTop:2,marginBottom:10}}>Purchases the supplier delivered directly to stores - they never enter the main tank or the diesel tanker. Everything bought should reach a store.</div>
        <div style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",minWidth:700}}><thead><tr style={{background:"#F4F4F4"}}>{["Date","Supplier","Received","Delivered to","Check"].map(h=>(<th key={h} style={{...th,whiteSpace:"nowrap"}}>{h}</th>))}</tr></thead>
        <tbody>{direct.map(p=>{const rec=p.litresReceived??p.litres;const ds=(deliveries||[]).filter(d=>d.purchaseId===p.id);const left=Math.round(rec-ds.reduce((a,d)=>a+d.litres,0));
          return(<tr key={p.id}><td style={{...tc,whiteSpace:"nowrap",fontWeight:600}}>{fmtDayLabel(p.date)}</td><td style={tc}>{p.supplier}</td><td style={tc}>{L(rec)}</td>
            <td style={{...tc,fontSize:12}}>{ds.length?ds.map(d=>d.storeLoc+" "+d.litres.toLocaleString()+" L").join(", "):<span style={{color:"#A8A8A8"}}>none yet</span>}</td>
            <td style={tc}>{left===0?pill({t:"All delivered",c:"#24A148",bg:"#DEFBE6"}):left>0?pill({t:left.toLocaleString()+" L not delivered",c:"#DA1E28",bg:"#FFF1F1"}):pill({t:Math.abs(left).toLocaleString()+" L more delivered than bought",c:"#B45309",bg:"#FFF8E1"})}</td></tr>);})}</tbody></table></div>
      </div>);})()}

    <div style={card}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:10,flexWrap:"wrap",marginBottom:10}}>
        <div><h3 style={{fontSize:15,fontWeight:700,margin:0}}>Store tanks on {day===todayStr?"today":fmtDayLabel(day)}</h3>
          <div style={{fontSize:11,color:"#8D8D8D",marginTop:2,maxWidth:620}}>Opening + received - moved out - used = closing, from the readings staff enter. "Should have used" is the hours the generator ran x its usual rate.</div></div>
        <div style={{display:"flex",gap:8,alignItems:"center"}}><input type="date" value={day} max={todayStr} onChange={e=>setDay(e.target.value||todayStr)} style={{...inp,width:170,padding:"6px 10px"}}/><button onClick={exportStores} style={btn("#fff",P,"1.5px solid "+P)}>Export to Excel</button></div>
      </div>
      <div style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",minWidth:900}}><thead><tr style={{background:"#F4F4F4"}}>{["Store","Opening","+ Received","- Moved out","- Used","= Closing","Should have used","Difference","Note"].map(h=>(<th key={h} style={{...th,whiteSpace:"nowrap"}}>{h}</th>))}</tr></thead>
      <tbody>{sheet.map(r=>{const bad=r.over!=null&&r.over>Math.max(25,0.2*r.expected);const notAcc=r.sent-r.received;
        const note=noteOf(r);
        return(<tr key={r.store} style={{background:bad?"#FFF8F8":r.logged===0?"#FAFAFA":"transparent"}}>
        <td style={{...tc,fontWeight:600,whiteSpace:"nowrap"}}>{r.store}</td>
        <td style={tc}>{r.known?L(r.opening):"-"}</td>
        <td style={tc}>{r.received?L(r.received):"-"}</td>
        <td style={tc}>{r.movedOut?L(r.movedOut):"-"}</td>
        <td style={{...tc,fontWeight:600}}>{r.logged?L(r.used):"-"}</td>
        <td style={tc}>{r.known||r.logged?L(r.closing):"-"}</td>
        <td style={{...tc,color:"#525252"}}>{r.expected?L(r.expected):"-"}</td>
        <td style={{...tc,fontWeight:700,color:bad?"#DA1E28":"#525252"}}>{r.over!=null?(r.over>0?"+":"")+Math.round(r.over).toLocaleString()+" L":"-"}</td>
        <td style={{...tc,fontSize:12,color:r.logged===0?"#8D8D8D":notAcc>0?"#B45309":bad?"#DA1E28":"#525252"}}>{note}</td>
      </tr>);})}
      <tr style={{background:"#F4F4F4",fontWeight:700}}><td style={tc}>All stores</td><td style={tc}>{L(tot.opening)}</td><td style={tc}>{L(tot.received)}</td><td style={tc}>{L(tot.movedOut)}</td><td style={tc}>{L(tot.used)}</td><td style={tc}>{L(tot.closing)}</td><td style={tc}>{L(tot.expected)}</td><td style={tc}>{(()=>{const o=sheet.reduce((a,r)=>a+(r.over||0),0);return(o>0?"+":"")+Math.round(o).toLocaleString()+" L";})()}</td><td style={{...tc,fontSize:12,fontWeight:400}}>{sheet.filter(r=>r.logged===0).length} without a reading</td></tr>
      </tbody></table></div>
    </div>

    {modal&&<Modal title={modal.kind==="main"?"Main tank reading":modal.kind==="tanker"?"Check the diesel tanker":modal.loadId?"Change a diesel tanker loading":"Load the diesel tanker"} onClose={()=>setModal(null)}>
      <Field label="Date"><input type="date" style={inp} value={modal.date} max={todayStr} onChange={e=>setDate(e.target.value)}/></Field>
      {modal.kind==="load"&&<Field label="What happened"><div style={{display:"flex",gap:8,flexWrap:"wrap"}}>{[["load","Loaded from the main tank into the diesel tanker"],["return","Poured back from the diesel tanker into the main tank"]].map(([v,t])=>(<button key={v} onClick={()=>setModal({...modal,sub:v})} style={btn(modal.sub===v?"#D0E2FF":"#fff",modal.sub===v?P:"#525252","1.5px solid "+(modal.sub===v?P:"#E0E0E0"))}>{t}</button>))}</div></Field>}
      <Field label={modal.kind==="main"?"Litres on the gauge (morning, before loading)":modal.kind==="tanker"?"Litres left in the diesel tanker (end of the day, after deliveries)":"Litres"}>
        <div style={{display:"flex",gap:8}}><input type="number" step="1" min="0" disabled={!!modal.existingId&&!isSuper} style={{...inp,fontSize:18,fontWeight:700}} value={modal.litres} onChange={e=>setModal({...modal,litres:e.target.value})} placeholder="e.g. 21400"/>
        {modal.kind==="tanker"&&<button onClick={()=>setModal({...modal,litres:"0"})} style={btn("#fff","#525252","1.5px solid #E0E0E0")}>Empty</button>}</div>
      </Field>
      {modal.kind!=="load"&&(()=>{const exp=expectedFor(modal.kind,modal.date);const v=parseFloat(modal.litres);const diff=(exp!=null&&!isNaN(v))?Math.round(v-exp):null;
        return exp!=null?<div style={{padding:"8px 12px",borderRadius:8,background:"#F4F4F4",fontSize:12,marginBottom:12}}>Should be about <b>{L(exp)}</b>{diff!=null&&<> - {pill(diffWord(diff,modal.kind==="main"?MAIN_TOL_L:TANKER_TOL_L))}</>}</div>
          :<div style={{padding:"8px 12px",borderRadius:8,background:"#F4F4F4",fontSize:12,marginBottom:12}}>{modal.kind==="main"?"This is the first reading - tracking starts from it.":"No expected figure yet."}</div>;})()}
      {modal.existingId&&(isSuper?<div style={{fontSize:12,color:"#0043CE",marginBottom:10}}>Already recorded for this date - saving will change it.</div>
        :<div style={{fontSize:12,color:"#525252",marginBottom:10,display:"flex",gap:5,alignItems:"flex-start"}}><Lock size={12} style={{flexShrink:0,marginTop:1}}/><span>Already counted for this date. Only the Super Admin can change the litres - you can still add a photo or a note.</span></div>)}
      {modal.kind!=="load"&&<Field label="Photo of the gauge (optional)">
        {modal.preview?<div style={{position:"relative"}}><img src={modal.preview} style={{width:"100%",maxHeight:180,objectFit:"cover",borderRadius:10}}/><button onClick={()=>setModal({...modal,preview:"",photo:null})} style={{position:"absolute",top:6,right:6,background:"rgba(0,0,0,0.6)",border:"none",borderRadius:"50%",width:24,height:24,cursor:"pointer"}}><X size={12} color="#fff"/></button></div>
        :<input type="file" accept="image/*" capture="environment" onChange={e=>{const f=e.target.files?.[0];if(!f)return;const rd=new FileReader();rd.onload=ev=>setModal(m=>({...m,photo:f,preview:ev.target.result}));rd.readAsDataURL(f);}}/>}
      </Field>}
      <Field label="Notes (optional)"><input style={inp} value={modal.notes} onChange={e=>setModal({...modal,notes:e.target.value})} placeholder={modal.kind==="load"?"e.g. for Akure and Ondo stores":"e.g. read by the driver at 7am"}/></Field>
      {msg&&<div style={{padding:10,borderRadius:8,background:"#FFF1F1",color:"#A2191F",fontSize:12,marginBottom:10}}>{msg}</div>}
      <button disabled={busy} onClick={save} style={{...btn(busy?"#C6C6C6":P),width:"100%",padding:12,fontSize:14}}>{busy?"Saving...":"Save"}</button>
    </Modal>}
  </div>);
}

// ============================================
// Every photo saved with a diesel reading: the hour meter (gen_photo_url), the tank gauge
// (diesel_level_photo_url) and the NEPA meter (nepa_photo_url). The readings table used to link only
// the hour-meter photo, so a reading with a tank photo alone showed no camera at all (2026-11-26).
const readingPhotos=r=>[
  {key:"gen",label:"Hour meter",url:r.genPhotoUrl},
  {key:"tank",label:"Tank level",url:r.dieselLevelPhotoUrl},
  {key:"nepa",label:"NEPA meter",url:r.nepaPhotoUrl},
].filter(p=>p.url&&String(p.url).trim());
function ReadingPhotoCard({label,url,typed}){
  const [bad,setBad]=useState(false);
  return(<div style={{border:"1px solid #E8ECF1",borderRadius:10,overflow:"hidden",background:"#fff"}}>
    <div style={{padding:"8px 10px",borderBottom:"1px solid #F4F4F4"}}><div style={{fontSize:11,fontWeight:700,color:"#525252",textTransform:"uppercase",letterSpacing:"0.04em"}}>{label}</div>
      {typed&&<div style={{fontSize:12,color:"#161616",marginTop:2}}>{typed}</div>}</div>
    {bad?<div style={{padding:"30px 10px",textAlign:"center",fontSize:12,color:"#8D8D8D",background:"#F7F8FA"}}>This photo could not be loaded.</div>
      :<a href={url} target="_blank" rel="noreferrer" title="Open full size" style={{display:"block",background:"#F4F4F4"}}><img src={url} alt={label+" photo"} loading="lazy" onError={()=>setBad(true)} style={{display:"block",width:"100%",height:300,objectFit:"contain"}}/></a>}
    <div style={{padding:"6px 10px",textAlign:"right"}}><a href={url} target="_blank" rel="noreferrer" style={{fontSize:12,color:P,fontWeight:600}}>Open full size</a></div>
  </div>);
}
function DieselMgmtPage({dieselPurchases:_dp,setDieselPurchases,dieselDistributions:_dd,setDieselDistributions,locations:_locs,vendors,user,dieselReadings:_dr,setDieselReadings,generators:_gens,genBaselines:_gb,setGenBaselines,dieselTransfers:_dt,setDieselTransfers,vehicles,powerPeriods,nepaPeriodLogs,stockChecks,setStockChecks,tankerLoads,setTankerLoads,depotReady,routesReady,losses,setLosses,lossesReady,nepaSupply,setNepaSupply,nepaSupplyReady}){
  // Store-staff scope: filter everything to their own store. Admin/Fleet Manager see all.
  const isStaff=user?.role==="Store Staff";
  // Purchase/delivery edits are a manager's job. Before 2026-10-05 the row buttons
  // had no role check (Viewers could delete purchases, staff could shrink their own
  // deliveries); the database now refuses those too (20261005_access_rules.sql).
  const canManage=user?.role==="Super Admin"||user?.role==="Fleet Manager";
  // counted days: only the Super Admin changes what a count already covers (stockLock)
  const lock=stockLock(stockChecks);const superUser=user?.role==="Super Admin";
  const lockTag=<span title={lock.why} style={{display:"inline-flex",alignItems:"center",gap:3,fontSize:10,fontWeight:700,color:"#8D8D8D",whiteSpace:"nowrap"}}><Lock size={11}/>Counted</span>;
  const scopeStore=isStaff?(user?.store_location||""):null;
  const generators=scopeStore?(_gens||[]).filter(g=>g.loc===scopeStore):_gens;
  const dieselReadings=scopeStore?_dr.filter(r=>r.storeLoc===scopeStore):_dr;
  const dieselDistributions=scopeStore?(_dd||[]).filter(d=>d.storeLoc===scopeStore):_dd;
  const dieselTransfers=scopeStore?(_dt||[]).filter(t=>t.storeLoc===scopeStore):(_dt||[]);
  const genBaselines=scopeStore?(_gb||[]).filter(b=>(generators||[]).some(g=>g.id===b.generator_id)):_gb;
  const dieselPurchases=scopeStore?[]:_dp;   // staff don't see admin purchases
  const locations=scopeStore?[scopeStore]:_locs;
  const [tab,setTab]=useState(scopeStore?"readings":"overview");
  const [showAddPurchase,setShowAddPurchase]=useState(false);
  const [showDistribute,setShowDistribute]=useState(false);
  const [distPurchaseId,setDistPurchaseId]=useState(null);
  const [distAuto,setDistAuto]=useState(false);   // purchase pre-picked by the app (changeable), not opened from a purchase row
  const [saving,setSaving]=useState(false);
  const [msg,setMsg]=useState("");
  const today=new Date().toISOString().split("T")[0];
  const [pf,setPf]=useState({date:today,supplier:"",litres:"",litresReceived:"",pricePerL:"",notes:"",destination:"main",drops:[{storeLoc:"",litres:""}]});
  const [distSource,setDistSource]=useState("tanker");   // where this delivery physically came from
  const [df,setDf]=useState({date:today,storeLoc:"",litres:"",notes:""});
  const [editDist,setEditDist]=useState(null);
  const [editPurchase,setEditPurchase]=useState(null);
  // Accept a loss (Super Admin only): {purchase, location, litres, date, reason}
  const [lossForm,setLossForm]=useState(null);
  const saveLoss=async()=>{
    const f=lossForm;const litres=parseFloat(f.litres);
    if(!(litres>0)){setMsg("Error: Enter the litres lost.");return;}
    if(!f.reason||f.reason.trim().length<3){setMsg("Error: Give the reason for the loss.");return;}
    if(litres>purchaseRemaining(f.purchase)){setMsg("Error: Only "+purchaseRemaining(f.purchase).toLocaleString()+" L of this purchase is left on the books.");return;}
    setSaving(true);setMsg("");
    try{const row=await db.addDieselLoss({purchase_id:f.purchase.id,date:f.date,location:f.location,litres,reason:f.reason.trim()});setLosses(prev=>[...prev,toLOSS(row)]);setLossForm(null);setMsg("Loss accepted.");setTimeout(()=>setMsg(""),3000);}
    catch(e){setMsg("Error: "+e.message);}setSaving(false);
  };
  const undoLoss=async(l)=>{
    if(!confirm("Undo this accepted loss ("+l.litres.toLocaleString()+" L, "+l.reason+")? The litres go back on the books and will show as missing again."))return;
    try{await db.deleteDieselLoss(l.id);setLosses(prev=>prev.filter(x=>x.id!==l.id));}catch(e){alert("Error: "+e.message);}
  };
  // red "missing" / amber "loss accepted" lines for a purchase, and the Super Admin's Accept loss button
  const lossBadges=(p)=>{const st=pstock.byId[p.id];if(!st||(!st.missing&&!st.lossAccepted))return null;const acc=(losses||[]).filter(l=>l.purchaseId===p.id);
    return(<div style={{marginTop:3,display:"flex",flexDirection:"column",alignItems:"flex-end",gap:3}}>
      {st.missing>0&&<div style={{display:"flex",alignItems:"center",gap:6}}><span style={{fontSize:10,fontWeight:800,padding:"2px 7px",borderRadius:4,background:"#FFF1F1",color:"#DA1E28",border:"1px solid #FFB3B8"}}>{st.missing.toLocaleString()} L MISSING</span>
        {isSuper&&lossesReady&&<button onClick={()=>{setMsg("");setLossForm({purchase:p,location:depot.mainVar<0?"main":"tanker",litres:String(st.missing),date:ngDate(Date.now()),reason:""});}} style={{padding:"2px 8px",borderRadius:5,border:"1px solid #DA1E28",background:"#fff",color:"#DA1E28",fontSize:10,fontWeight:700,cursor:"pointer"}}>Accept loss</button>}</div>}
      {acc.map(l=>(<div key={l.id} style={{display:"flex",alignItems:"center",gap:6}} title={l.reason}><span style={{fontSize:10,fontWeight:700,padding:"2px 7px",borderRadius:4,background:"#FFF8E1",color:"#B45309"}}>{l.litres.toLocaleString()} L loss accepted ({l.location==="tanker"?"tanker":"main tank"}): {l.reason.length>40?l.reason.slice(0,40)+"...":l.reason}</span>{isSuper&&<button onClick={()=>undoLoss(l)} style={{border:"none",background:"none",color:"#8D8D8D",fontSize:10,cursor:"pointer",textDecoration:"underline"}}>undo</button>}</div>))}
    </div>);};
  const handleEditPurchase=async()=>{
    if(!editPurchase)return;setSaving(true);setMsg("");
    try{
      const row=await db.updateDieselPurchase(editPurchase.id,{date:editPurchase.date,supplier:editPurchase.supplier,litres:parseFloat(editPurchase.litres)||0,litres_received:editPurchase.litresReceived!==""&&editPurchase.litresReceived!=null?parseFloat(editPurchase.litresReceived):null,price_per_litre:parseFloat(editPurchase.pricePerL)||0});
      setDieselPurchases(dieselPurchases.map(p=>p.id===editPurchase.id?toDP(row):p));
      setEditPurchase(null);setMsg("Purchase updated!");setTimeout(()=>setMsg(""),3000);
    }catch(e){setMsg("Error: "+e.message);}
    setSaving(false);
  };
  // Readings tab filters
  const [rdStore,setRdStore]=useState("");
  const [rdGen,setRdGen]=useState("");
  const [rdFrom,setRdFrom]=useState("");
  const [rdTo,setRdTo]=useState("");
  const [rdPage,setRdPage]=useState(0);
  const [rdPageSize,setRdPageSize]=useState(25);
  const [dscRow,setDscRow]=useState(null); // flagged reading being explained (+ its opening level)
  const [noteRow,setNoteRow]=useState(null); // reading whose notes/transfers popup is open
  const [photoRow,setPhotoRow]=useState(null); // reading whose photos are open
  const [dscPeriod,setDscPeriod]=useState(30); // Discrepancies tab: days back (0 = all time)
  const [dscStore,setDscStore]=useState("");
  // Per reading: days since the same asset's previous reading + that reading's
  // tank level. Used to spot impossible hour-meter values (negative, or more
  // than 48 h per day of gap -- same limit as the Diesel Log save guard) so
  // they are left out of totals instead of producing "-22,120,011 hours".
  const rdPrev=useMemo(()=>{const m={};const by={};(dieselReadings||[]).forEach(r=>{(by[r.generatorId]=by[r.generatorId]||[]).push(r);});Object.values(by).forEach(a=>{a.sort((x,y)=>x.date.localeCompare(y.date));a.forEach((r,i)=>{const pv=a[i-1];m[r.id]={gapDays:pv?Math.max(1,Math.round((new Date(r.date)-new Date(pv.date))/864e5)):1,prevLevel:r.openEst??null};});});return m;},[dieselReadings]);
  const hoursOk=(r)=>r.hoursRun==null||(r.hoursRun>=0&&r.hoursRun<=48*((rdPrev[r.id]||{}).gapDays||1));
  const [wtStore,setWtStore]=useState(null); // Watchtower drill-down store
  const [cmpMonth,setCmpMonth]=useState(()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`;}); // Compliance calendar month
  // Paid = invoice quantity (drives cost). Received = actual litres that came
  // out of the tanker (drives physical stock). Excess = received - paid (free).
  // Reconciliation rows (supplier marker) are opening-balance adjustments from
  // a physical stock take — they move stock but are NOT real purchases.
  const ADJ_SUPPLIER="STOCK RECONCILIATION";
  const isAdj=(p)=>(p.supplier||"")===ADJ_SUPPLIER;
  const receivedOf=(p)=>p.litresReceived!=null?p.litresReceived:p.litres;
  const realPurchases=dieselPurchases.filter(p=>!isAdj(p));
  const totalPurchased=realPurchases.reduce((s,p)=>s+p.litres,0);   // paid (real tankers only)
  const totalReceivedReal=realPurchases.reduce((s,p)=>s+receivedOf(p),0);
  const adjTotal=dieselPurchases.filter(isAdj).reduce((s,p)=>s+receivedOf(p),0);
  const totalSpent=realPurchases.reduce((s,p)=>s+(p.litres*(p.pricePerL||0)),0);
  const totalDistributed=dieselDistributions.reduce((s,d)=>s+d.litres,0);
  const totalExcess=totalReceivedReal-totalPurchased;          // free diesel gained (real tankers)
  const totalLost=(losses||[]).reduce((s,l)=>s+l.litres,0);
  let stockInHand=totalReceivedReal+adjTotal-totalDistributed-totalLost;  // on the books, incl. stock takes, minus accepted losses
  const excessPct=totalPurchased>0&&stockInHand<0?Math.abs(stockInHand)/totalPurchased*100:0;
  const pricedLitres=realPurchases.filter(p=>(p.pricePerL||0)>0).reduce((s,p)=>s+p.litres,0);
  const avgPrice=pricedLitres>0?(totalSpent/pricedLitres):0;
  // Physical stock right now (main tank + tanker), for the Distribute warning and the overview.
  const depot=depotLedger({checks:stockChecks||[],loads:tankerLoads||[],purchases:dieselPurchases,deliveries:dieselDistributions,losses:losses||[],today:ngDate(Date.now())});
  const alloc=allocateDeliveries({purchases:dieselPurchases,deliveries:dieselDistributions,losses:losses||[],ledger:depot});   // who paid for each delivery (first in, first out)
  const purchaseDistributed=(pid)=>alloc.byPurchase[pid]||0;
  const lostOn=(pid)=>(losses||[]).filter(l=>l.purchaseId===pid).reduce((s,l)=>s+l.litres,0);   // accepted losses
  const purchaseRemaining=(p)=>receivedOf(p)-purchaseDistributed(p.id)-lostOn(p.id);  // on the books: received - delivered - accepted losses
  // A delivery from the diesel tanker starts on the OLDEST purchase that still has
  // diesel and runs on into the next ones (allocateDeliveries) -- the diesel in the
  // tanker is mixed, so nobody picks a purchase. Straight-from-a-supplier deliveries
  // still name their purchase.
  const pstock=purchaseStock({purchases:dieselPurchases,deliveries:dieselDistributions,losses:losses||[],ledger:depot});
  stockInHand+=depot.netVar||0;   // the counts' variances not yet signed off (accepted losses are already out)
  const deliverableOf=p=>pstock.byId[p.id]?pstock.byId[p.id].deliverable:purchaseRemaining(p);   // left minus litres pinned as missing
  const isSuper=user?.role==="Super Admin";
  const isDirect=p=>p.destination==="direct";
  const tankerQueue=()=>dieselPurchases.filter(p=>!isAdj(p)&&!isDirect(p)&&deliverableOf(p)>0).sort((a,b)=>(a.date||"").localeCompare(b.date||"")||String(a.createdAt||"").localeCompare(String(b.createdAt||"")));
  const oldestWithDiesel=()=>{const ps=tankerQueue();return ps[0]?ps[0].id:null;};
  // What a new diesel-tanker delivery would be paid from -- the same allocateDeliveries the books use
  const distPreview=(litres,date)=>{const start=oldestWithDiesel();const sp=dieselPurchases.find(p=>p.id===start);const late=sp&&date&&(sp.date||"")>date?sp:null;   // bought AFTER this delivery's date: a date is wrong somewhere
    if(!(litres>0))return{start,late,parts:[],uncovered:0};if(!start)return{start,late,parts:[],uncovered:litres};
    const al=allocateDeliveries({purchases:dieselPurchases,deliveries:[...dieselDistributions,{id:"__new",purchaseId:start,date,litres,source:"tanker",createdAt:"~"}],losses:losses||[],ledger:depot});
    return{start,late,parts:al.parts.__new||[],uncovered:al.uncovered.__new||0};};
  const storeStats=locations.map(loc=>{
    const dist=dieselDistributions.filter(d=>d.storeLoc===loc);
    const readings=dieselReadings.filter(r=>r.storeLoc===loc);
    const received=dist.reduce((s,d)=>s+d.litres,0);
    const consumed=readings.reduce((s,r)=>s+(r.usedL||0),0);
    return{loc,received,consumed,balance:received-consumed,distCount:dist.length};
  }).filter(s=>s.received>0||s.consumed>0).sort((a,b)=>b.received-a.received);
  const blankPf=()=>({date:today,supplier:"",litres:"",litresReceived:"",pricePerL:"",notes:"",destination:"main",drops:[{storeLoc:"",litres:""}]});
  const handleAddPurchase=async()=>{
    if(!pf.supplier||!pf.litres||!pf.pricePerL){setMsg("Error: Fill in supplier, litres, and price per litre.");return;}
    const direct=routesReady&&pf.destination==="direct";
    const recv=pf.litresReceived!==""&&pf.litresReceived!=null?parseFloat(pf.litresReceived):parseFloat(pf.litres);
    const drops=direct?pf.drops.filter(d=>d.storeLoc||d.litres):[];
    if(direct){
      if(drops.some(d=>!d.storeLoc||!(parseFloat(d.litres)>0))){setMsg("Error: Each store needs a store and litres.");return;}
      const sum=drops.reduce((a,d)=>a+parseFloat(d.litres),0);
      if(sum>recv){setMsg("Error: The stores add up to "+sum.toLocaleString()+" L, more than the "+recv.toLocaleString()+" L received.");return;}
      if(sum<recv&&!confirm((sum?"The stores add up to "+sum.toLocaleString()+" L of the "+recv.toLocaleString()+" L received.":"No stores entered yet.")+"\n\nSave anyway? Record the rest later with Distribute -> Straight from a supplier."))return;
    }
    setSaving(true);setMsg("");
    try{
      const row=await db.addDieselPurchase(fromDP({date:pf.date,supplier:pf.supplier,litres:parseFloat(pf.litres),litresReceived:pf.litresReceived!==""&&pf.litresReceived!=null?parseFloat(pf.litresReceived):null,pricePerL:parseFloat(pf.pricePerL),notes:pf.notes,purchasedBy:user.uid,...(routesReady?{destination:direct?"direct":pf.destination==="tanker"?"tanker":"main"}:{})}));
      setDieselPurchases([toDP(row),...dieselPurchases]);
      const added=[];
      for(const d of drops){const r=await db.addDieselDistribution(fromDD2({purchaseId:row.id,date:pf.date,storeLoc:d.storeLoc,litres:parseFloat(d.litres),notes:"",distributedBy:user.uid,source:"direct"}));added.push(toDD(r));}
      if(added.length)setDieselDistributions(prev=>[...added,...prev]);
      setShowAddPurchase(false);setPf(blankPf());
      setMsg(direct?"Purchase recorded, delivered straight to "+added.length+" store"+(added.length===1?"":"s")+"!":pf.destination==="tanker"?"Purchase recorded, pumped straight into the diesel tanker!":"Purchase recorded!");setTimeout(()=>setMsg(""),3000);
    }catch(e){setMsg("Error: "+(/destination_check/.test(e.message||"")?"Buying straight into the diesel tanker needs a one-time database update: run supabase/migrations/20261103_tanker_purchases.sql in the Supabase SQL editor.":e.message));}setSaving(false);
  };
  const handleDistribute=async()=>{
    if(!df.storeLoc||!df.litres){setMsg("Error: Select a store and enter litres.");return;}
    const litres=parseFloat(df.litres);
    const fromSupplier=routesReady&&distSource==="direct";
    if(fromSupplier&&!distPurchaseId){setMsg("Error: Choose the purchase the supplier delivered.");return;}
    // warn (never block) when the tanker can't hold what is being delivered: usually a loading not recorded yet
    const tankerShort=routesReady&&!fromSupplier&&depot.start&&litres>Math.max(0,depot.tankerNow);
    if(tankerShort&&!confirm("The diesel tanker only has "+Math.max(0,depot.tankerNow).toLocaleString()+" L on record, and this delivery is "+litres.toLocaleString()+" L.\n\nWas a loading or a purchase into the diesel tanker not recorded yet? (Daily stock -> Load diesel tanker, or Log Purchase -> Into the diesel tanker)\n\nSave the delivery anyway?"))return;
    if(fromSupplier){const p=dieselPurchases.find(x=>x.id===distPurchaseId);if(p&&litres>purchaseRemaining(p)){setMsg("Error: Only "+purchaseRemaining(p).toLocaleString()+" L left on "+p.supplier+" ("+p.date+").");return;}}
    const pv=fromSupplier?null:distPreview(litres,df.date);
    if(pv&&pv.late&&!confirm("The oldest purchase with diesel left, "+pv.late.supplier+", was bought on "+pv.late.date+" - AFTER this delivery's date ("+df.date+").\n\nIs the delivery date or the purchase date wrong? This delivery will be paid from "+pv.late.supplier+".\n\nSave the delivery anyway?"))return;
    if(pv&&pv.uncovered>0&&!tankerShort&&!confirm(Math.round(pv.uncovered).toLocaleString()+" L of this delivery is not covered by any purchase that had reached the diesel tanker by "+df.date+".\n\nWas a purchase or a loading not recorded yet, or recorded with a later date? Correct it and this delivery is paid from it automatically.\n\nSave the delivery anyway?"))return;
    setSaving(true);setMsg("");
    try{
      const row=await db.addDieselDistribution(fromDD2({purchaseId:fromSupplier?distPurchaseId:pv.start,date:df.date,storeLoc:df.storeLoc,litres,notes:df.notes,distributedBy:user.uid,...(routesReady?{source:fromSupplier?"direct":"tanker"}:{})}));
      setDieselDistributions([toDD(row),...dieselDistributions]);
      setShowDistribute(false);setDf({date:today,storeLoc:"",litres:"",notes:""});setDistPurchaseId(null);setDistAuto(false);
      setMsg("Distribution recorded!");setTimeout(()=>setMsg(""),3000);
    }catch(e){setMsg("Error: "+e.message);}setSaving(false);
  };
  const handleDeletePurchase=async(id)=>{
    if(dieselDistributions.some(d=>d.purchaseId===id)||(alloc.byPurchase[id]||0)>0){alert("Cannot delete — this purchase has distributions.");return;}
    if(!confirm("Delete this purchase?"))return;
    try{await db.deleteDieselPurchase(id);setDieselPurchases(dieselPurchases.filter(p=>p.id!==id));}catch(e){alert("Error: "+e.message);}
  };
  // Fix 2: a delivery the store already ACCEPTED is in its reading for that day
  // (diesel_added) -- deleting or correcting it moves that reading too.
  const handleDeleteDistribution=async(id)=>{
    const d=dieselDistributions.find(x=>x.id===id);
    if(!confirm("Delete this distribution?"+(d&&d.confirmed?"\n\n"+d.storeLoc+" already accepted it - their reading for "+fmtDayLabel(d.date)+" will be reduced by "+(d.litres||0).toLocaleString()+" L.":"")))return;
    try{await db.deleteDieselDistribution(id);setDieselDistributions(dieselDistributions.filter(x=>x.id!==id));
      if(d&&d.confirmed)await shiftReadingAdded({storeLoc:d.storeLoc,date:d.date,delta:-(d.litres||0)},_dr,setDieselReadings,_gens);
    }catch(e){alert("Error: "+e.message);}
  };
  const handleEditDistribution=async()=>{
    if(!editDist)return;setSaving(true);setMsg("");
    const before=dieselDistributions.find(x=>x.id===editDist.id);
    try{const row=await db.updateDieselDistribution(editDist.id,{date:editDist.date,store_location:editDist.storeLoc,litres:parseFloat(editDist.litres),notes:editDist.notes||""});
    const after=toDD(row);
    setDieselDistributions(dieselDistributions.map(d=>d.id===editDist.id?after:d));setEditDist(null);setMsg("Distribution updated!");setTimeout(()=>setMsg(""),3000);
    if(before&&before.confirmed){
      if(before.storeLoc===after.storeLoc&&before.date===after.date)await shiftReadingAdded({storeLoc:after.storeLoc,date:after.date,delta:(after.litres||0)-(before.litres||0)},_dr,setDieselReadings,_gens);
      else{await shiftReadingAdded({storeLoc:before.storeLoc,date:before.date,delta:-(before.litres||0)},_dr,setDieselReadings,_gens);
        await shiftReadingAdded({storeLoc:after.storeLoc,date:after.date,delta:after.litres||0},_dr,setDieselReadings,_gens);}
    }
    }catch(e){setMsg("Error: "+e.message);}setSaving(false);
  };
  const tabs=scopeStore?["readings","compliance","transfers","distributions","stores","baselines","discrepancies"]:["overview","daily stock","watchtower","readings","compliance","nepa supply","transfers","purchases","distributions","stores","baselines","discrepancies"];
  // Staff KPI values (their store only)
  const staffReceived=dieselDistributions.reduce((s,d)=>s+(d.litres||0),0);
  const staffConsumed=dieselReadings.reduce((s,r)=>s+(r.usedL||0),0);
  // Diesel in Tank = latest recorded level per asset, summed. This is the
  // store's real balance — a received-minus-consumed ledger misleads for
  // locally-buying stores (their purchases aren't admin distributions).
  const staffTankRows=(()=>{const byT={};dieselReadings.forEach(r=>{const k=r.tank||r.generatorId;const b=byT[k];if(r.dieselLevelActual!=null&&(!b||r.date>b.date||(r.date===b.date&&String(r.createdAt||"")>String(b.createdAt||""))))byT[k]=r;});return Object.values(byT);})();   // per tank (a store's generators share one)
  const staffTank=staffTankRows.reduce((s,r)=>s+r.dieselLevelActual,0);
  const staffTankAsOf=staffTankRows.length?staffTankRows.map(r=>r.date).sort().slice(-1)[0]:null;
  return(<div style={{maxWidth:1000}}>
    {dscRow&&(()=>{
      const g=(generators||[]).find(x=>x.id===dscRow.generatorId);
      const bl=genBaselines?.find(b=>b.generator_id===dscRow.generatorId);
      const hours=dscRow.hoursRun||0;
      const rate=bl?.avg_litres_per_hour??null;
      const expected=(rate!=null&&hours)?Math.round(hours*rate):null;   // model = hours × rate
      // the store's other generator logged the same day (one tank): show the whole day
      const sameDay=(dieselReadings||[]).filter(x=>dscRow.tank&&x.tank===dscRow.tank&&x.date===dscRow.date).sort((a,b)=>String(a.createdAt||"").localeCompare(String(b.createdAt||"")));
      const shared=sameDay.length>1;
      const openL=shared?sameDay[0].openEst:dscRow.openLevel;const added=shared?sameDay.reduce((s,x)=>s+(x.dieselAdded||0),0):(dscRow.dieselAdded||0);const closeL=shared?sameDay[sameDay.length-1].levelEst:dscRow.dieselLevelActual;
      const txOut=shared?Math.max(0,-sameDay.reduce((s,x)=>s+(x.tfL||0),0)):dscRow.tfL!=null?Math.max(0,-dscRow.tfL):(dieselTransfers||[]).filter(t=>t.date===dscRow.date&&(t.sourceGenId===dscRow.generatorId||(!t.sourceGenId&&t.storeLoc===dscRow.storeLoc))).reduce((s,t)=>s+(t.litres||0),0);
      const tankDrop=(openL!=null&&closeL!=null)?openL+added-closeL:null;      // raw drop (incl. transfers)
      const dayUsed=shared?sameDay.reduce((s,x)=>s+(x.usedL||0),0):null;
      const genUsed=dscRow.usedL!=null?Math.max(0,dscRow.usedL):(tankDrop!=null?Math.max(0,tankDrop-txOut):null);          // what the generator actually burned
      const disc=dscRow.discrepancyLitres;
      const pct=(expected&&expected>0&&disc!=null)?Math.round(Math.abs(disc)/expected*100):null;
      const usedLess=disc!=null&&disc>0; // gen used LESS than predicted (tank higher than expected)
      const rs={display:"flex",justifyContent:"space-between",gap:12,padding:"7px 0",borderBottom:"1px solid #F4F4F4",fontSize:13};
      return(<Modal title="Why this reading is flagged" onClose={()=>setDscRow(null)}>
        <div style={{fontSize:12,color:"#8D8D8D",marginBottom:12}}>{g?.name||dscRow.generatorId} — {dscRow.storeLoc} — {dscRow.date}</div>
        {shared&&<div style={{fontSize:12,color:"#525252",marginBottom:12,padding:"8px 10px",background:"#F4F4F4",borderRadius:8}}>{sameDay.filter(x=>x.id!==dscRow.id).map(x=>(generators||[]).find(gg=>gg.id===x.generatorId)?.name||x.generatorId).join(", ")} was logged the same day. Both generators use the same tank, so the tank figures below are for the whole day and the diesel used is shared between them by how much each should have burned.</div>}
        <div style={{marginBottom:14}}>
          <div style={rs}><span>Generator ran</span><b>{hours.toFixed(1)} h</b></div>
          <div style={rs}><span>Store's learned rate</span><b>{rate!=null?rate.toFixed(1)+" L/hr":"—"}</b></div>
          <div style={rs}><span>Expected use (hours × rate)</span><b>{expected!=null?expected.toLocaleString()+" L":"—"}</b></div>
          <div style={{...rs,color:"#8D8D8D"}}><span>Tank level</span><b>{openL!=null?openL.toLocaleString():"?"} → {closeL!=null?closeL.toLocaleString():"?"} L{added>0?`  (+${added.toLocaleString()} received)`:""}</b></div>
          <div style={{...rs,color:"#8D8D8D"}}><span>Tank dropped</span><b>{tankDrop!=null?tankDrop.toLocaleString()+" L":"—"}</b></div>
          {txOut>0&&<div style={{...rs,color:"#8A3FFC"}}><span>… of which transferred out</span><b>−{txOut.toLocaleString()} L</b></div>}
          {shared&&<div style={{...rs,color:"#8D8D8D"}}><span>Used by both generators{txOut>0?" (drop − transfers)":""}</span><b>{dayUsed.toLocaleString()} L</b></div>}
          <div style={rs}><span style={{fontWeight:700}}>{shared?"This generator's share":"Used by generator"}{!shared&&txOut>0?" (drop − transfers)":""}</span><b>{genUsed!=null?genUsed.toLocaleString()+" L":"—"}</b></div>
          <div style={{...rs,borderBottom:"none"}}><span style={{fontWeight:700}}>Gap (used − expected)</span><b style={{color:"#DA1E28"}}>{disc!=null?`${Math.abs(disc).toLocaleString()} L ${usedLess?"less":"more"} than expected`:"—"}{pct!=null?` (${pct}%)`:""}</b></div>
        </div>
        <div style={{padding:"12px 14px",borderRadius:10,background:usedLess?"#EDF5FF":"#FFF1F1",border:"1px solid "+(usedLess?"#A6C8FF":"#FFB3B3"),fontSize:12.5,lineHeight:1.55,color:"#161616"}}>
          {usedLess
            ?<><b>The generator burned less diesel than its running hours predict.</b> It ran {hours.toFixed(1)} h{genUsed!=null?`, but only ${genUsed.toLocaleString()} L came out of the tank for it`:""}. Usually harmless: it ran below its average, the hour meter was over-read, or diesel was added without being logged. This is the <b>opposite</b> of the theft direction.</>
            :<><b>The generator used more diesel than its running hours predict.</b>{genUsed!=null?` Expected ~${expected?.toLocaleString()} L for ${hours.toFixed(1)} h, but ${genUsed.toLocaleString()} L was used${txOut>0?` (after ${txOut.toLocaleString()} L of logged transfers)`:""}.`:""} Worth checking: an <b>unrecorded</b> transfer, a leak, extra draw, or diesel removed. This is the direction that matters most for possible theft.</>}
        </div>
        <div style={{fontSize:11,color:"#8D8D8D",marginTop:10}}>A reading is flagged only when the gap is BOTH over 20% of expected use AND at least ~25 L (below that, dipstick reading error can't be told from a real difference). A flag is a prompt to look, not proof of a problem.</div>
        <div style={{display:"flex",justifyContent:"flex-end",marginTop:14}}><button onClick={()=>setDscRow(null)} style={{padding:"9px 20px",borderRadius:8,border:"none",background:P,color:"#fff",fontSize:13,fontWeight:600,cursor:"pointer"}}>Got it</button></div>
      </Modal>);
    })()}
    {photoRow&&(()=>{const r=photoRow,km=r.meterKh?" Kh":"",num=v=>v!=null?Number(v).toLocaleString():"-";
      const typed={gen:r.genHoursClosing!=null?"Typed: "+num(r.genHoursOpening)+km+" \u2192 "+num(r.genHoursClosing)+km+(r.hoursRun!=null&&!r.meterKh?" ("+Number(r.hoursRun).toFixed(1)+" h run)":""):null,
        tank:r.dieselLevelActual!=null?"Typed: "+num(r.dieselLevelActual)+" L in the tank":"No tank level typed",
        nepa:r.nepaMeterClosing!=null?"Typed: "+num(r.nepaMeterOpening)+" \u2192 "+num(r.nepaMeterClosing):null};
      const ph=readingPhotos(r);
      return(<Modal title={ph.length>1?"Reading photos ("+ph.length+")":"Reading photo"} onClose={()=>setPhotoRow(null)}>
        <div style={{fontSize:12,color:"#8D8D8D",marginBottom:14}}>{((generators||[]).find(x=>x.id===r.generatorId)||{}).name||r.generatorId}{" \u2014 "}{r.storeLoc}{" \u2014 "}{fmtDayLabel(r.date)}</div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(200px,1fr))",gap:12}}>
          {ph.map(p=><ReadingPhotoCard key={p.key} label={p.label} url={p.url} typed={typed[p.key]}/>)}
        </div>
        <div style={{display:"flex",justifyContent:"flex-end",marginTop:16}}><button onClick={()=>setPhotoRow(null)} style={{padding:"9px 20px",borderRadius:8,border:"none",background:P,color:"#fff",fontSize:13,fontWeight:600,cursor:"pointer"}}>Close</button></div>
      </Modal>);})()}
    {noteRow&&(<Modal title="Reading notes" onClose={()=>setNoteRow(null)}>
      <div style={{fontSize:12,color:"#8D8D8D",marginBottom:14}}>{noteRow.gen} — {noteRow.store} — {noteRow.date}</div>
      {noteRow.notes&&<div style={{marginBottom:noteRow.transfers.length?16:0}}><div style={{fontSize:11,fontWeight:700,color:"#525252",marginBottom:4,textTransform:"uppercase",letterSpacing:"0.04em"}}>Note</div><div style={{fontSize:13,lineHeight:1.5}}>{noteRow.notes}</div></div>}
      {noteRow.transfers.length>0&&<div><div style={{fontSize:11,fontWeight:700,color:"#8A3FFC",marginBottom:6,textTransform:"uppercase",letterSpacing:"0.04em"}}>Transferred out ({noteRow.transfers.length})</div>{noteRow.transfers.map((t,i)=>(<div key={i} style={{display:"flex",alignItems:"center",gap:8,padding:"7px 0",borderBottom:"1px solid #F4F4F4",fontSize:13}}><Send size={13} color="#8A3FFC"/>{t}</div>))}</div>}
      {!noteRow.notes&&!noteRow.transfers.length&&<div style={{fontSize:13,color:"#8D8D8D"}}>No notes.</div>}
      <div style={{display:"flex",justifyContent:"flex-end",marginTop:16}}><button onClick={()=>setNoteRow(null)} style={{padding:"9px 20px",borderRadius:8,border:"none",background:P,color:"#fff",fontSize:13,fontWeight:600,cursor:"pointer"}}>Close</button></div>
    </Modal>)}
    {msg&&<div style={{marginBottom:14,padding:"10px 16px",borderRadius:10,background:msg.startsWith("Error")?"#DA1E2818":"#24A14818",color:msg.startsWith("Error")?"#DA1E28":"#24A148",fontSize:13,fontWeight:500}}>{msg}</div>}
    {scopeStore&&<div style={{marginBottom:14,fontSize:13,color:"#525252"}}><span style={{fontWeight:700}}>{scopeStore}</span> — diesel supply, generators & readings for your store.</div>}
    <div style={{display:"grid",gridTemplateColumns:isMob()?"1fr 1fr":"repeat(4,1fr)",gap:12,marginBottom:20}}>
      {scopeStore?<>
        <Kpi icon={Send} label="Diesel Received" value={staffReceived.toLocaleString()+" L"} sub={dieselDistributions.length+" deliveries"}/>
        <Kpi icon={Fuel} label="Consumed" value={staffConsumed.toLocaleString()+" L"} sub={dieselReadings.length+" readings"}/>
        <Kpi icon={Package} label="Diesel in Tank" value={staffTank.toLocaleString()+" L"} sub={staffTankAsOf?"Latest reading "+staffTankAsOf:"No level recorded yet"}/>
        <Kpi icon={Zap} label="Generators" value={(generators||[]).length}/>
      </>:<>
        <Kpi icon={ShoppingCart} label="Total Purchased" value={totalPurchased.toLocaleString()+" L"} sub={"\u20A6"+totalSpent.toLocaleString()+(totalExcess>0?`  \u00B7  +${totalExcess.toLocaleString()} L excess`:"")}/>
        <Kpi icon={Send} label="Total Distributed" value={totalDistributed.toLocaleString()+" L"} sub={"to "+new Set(dieselDistributions.map(d=>d.storeLoc)).size+" stores"}/>
        <Kpi icon={Package} label="Stock in Hand" value={stockInHand.toLocaleString()+" L"} sub={stockInHand>=0?(totalExcess>0?`+${totalExcess.toLocaleString()} L excess gained`:"Received − distributed"):excessPct<=3?"Within normal variance":`Review: ${excessPct.toFixed(1)}% short — check records`} accent={stockInHand>=0?undefined:excessPct<=3?undefined:"#FF832B"}/>
        <Kpi icon={DollarSign} label="Avg Price/Litre" value={avgPrice?fmt(Math.round(avgPrice)):"-"} sub={dieselPurchases.length+" purchases"}/>
      </>}
    </div>
    {!scopeStore&&depot.start&&depot.netVar<0&&(()=>{
      const diffs=depot.counts.filter(c=>c.diff).slice(-4);const earlier=depot.counts.filter(c=>c.diff).length-diffs.length;
      const pinned=dieselPurchases.filter(p=>(pstock.byId[p.id]?.missing||0)>0);
      return(<div style={{padding:"12px 16px",borderRadius:10,background:"#FFF1F1",border:"1px solid #FFB3B8",color:"#A2191F",fontSize:13,marginBottom:14}}>
        <div style={{fontWeight:800,marginBottom:4}}>Diesel stock does not match the books: {Math.abs(depot.netVar).toLocaleString()} L not yet explained</div>
        {earlier>0&&<div>({earlier} earlier count{earlier===1?"":"s"} with a difference.)</div>}
        {diffs.map((c,i)=>(<div key={i}>{c.tank==="main"?"Main tank counted":"Diesel tanker checked"} {c.litres.toLocaleString()} L on {fmtDayLabel(c.date)}, the books expected {c.books.toLocaleString()} L: {c.diff<0?Math.abs(c.diff).toLocaleString()+" L missing":c.diff.toLocaleString()+" L more"}.</div>))}
        {depot.accepted>0&&<div>{depot.accepted.toLocaleString()} L already accepted as a loss.</div>}
        {pinned.length>0&&<div style={{marginTop:4}}>On purchase{pinned.length>1?"s":""}: {pinned.map(p=>p.supplier+" ("+p.date+") "+pstock.byId[p.id].missing.toLocaleString()+" L").join(", ")}.</div>}
        <div style={{marginTop:6,fontSize:12,color:"#525252"}}>If a count was wrong, the Super Admin corrects it in Daily stock. If the diesel is really gone, only the Super Admin can accept the loss, on the purchase (Overview or Purchases).</div>
      </div>);})()}
    <div style={{display:"flex",gap:6,marginBottom:16,flexWrap:"wrap"}}>
      {tabs.map(t=>(<button key={t} onClick={()=>setTab(t)} style={{padding:"8px 18px",borderRadius:8,border:tab===t?"1.5px solid "+P:"1.5px solid #E0E0E0",background:tab===t?"#D0E2FF":"#fff",color:tab===t?P:"#525252",fontSize:12,fontWeight:600,cursor:"pointer",textTransform:"capitalize"}}>{t==="nepa supply"?"NEPA supply":t}</button>))}
      <div style={{flex:1}}/>
      {canManage&&<><button onClick={()=>{setPf(blankPf());setShowAddPurchase(true);}} style={{display:"flex",alignItems:"center",gap:5,padding:"8px 16px",borderRadius:9,background:P,color:"#fff",border:"none",fontSize:12,fontWeight:600,cursor:"pointer"}}><Plus size={14}/>Log Purchase</button>
      <button onClick={()=>{setDistSource("tanker");setDistPurchaseId(oldestWithDiesel());setDistAuto(true);setShowDistribute(true);}} style={{display:"flex",alignItems:"center",gap:5,padding:"8px 16px",borderRadius:9,border:"1.5px solid "+P,background:"#D0E2FF",color:P,fontSize:12,fontWeight:600,cursor:"pointer"}}><Send size={14}/>Distribute</button>
</>}
    </div>
    {tab==="overview"&&(<div style={{display:"grid",gridTemplateColumns:isMob()?"1fr":"1fr 1fr",gap:16}}>
      <div style={{background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",padding:18}}>
        <h4 style={{fontSize:14,fontWeight:700,marginBottom:12,display:"flex",alignItems:"center",gap:6}}><ShoppingCart size={16} color={P}/>Recent Purchases</h4>
        {depot.start&&<div style={{fontSize:12,color:"#525252",padding:"8px 10px",borderRadius:8,background:"#F4F4F4",marginBottom:8}}>Bought, not yet at stores: <b>{(depot.mainNow+depot.tankerNow).toLocaleString()} L</b> = main tank {depot.mainNow.toLocaleString()} L + diesel tanker {depot.tankerNow.toLocaleString()} L{pstock.missingTotal>0&&<span style={{color:"#DA1E28",fontWeight:700}}> ({pstock.missingTotal.toLocaleString()} L missing, not yet explained)</span>}</div>}
        {dieselPurchases.length===0?<div style={{padding:20,textAlign:"center",color:"#8D8D8D",fontSize:13}}>No purchases yet. Click "Log Purchase" to start.</div>
        :dieselPurchases.slice(0,5).map(p=>{const rem=purchaseRemaining(p);const pct=Math.round((1-rem/p.litres)*100);return(<div key={p.id} style={{padding:"10px 0",borderBottom:"1px solid #F4F4F4"}}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}><div><div style={{fontSize:13,fontWeight:600}}>{p.supplier}{isDirect(p)&&<span style={{fontSize:9,fontWeight:700,padding:"1px 6px",borderRadius:4,background:"#FFF4EC",color:"#FF832B",marginLeft:6}}>STRAIGHT TO STORES</span>}{p.destination==="tanker"&&<span style={{fontSize:9,fontWeight:700,padding:"1px 6px",borderRadius:4,background:"#F6F2FF",color:"#8A3FFC",marginLeft:6}}>INTO THE DIESEL TANKER</span>}</div><div style={{fontSize:11,color:"#8D8D8D"}}>{p.date} {p.litres.toLocaleString()} L {fmt(p.litres*p.pricePerL)}</div></div><div style={{textAlign:"right"}}><div style={{fontSize:12,fontWeight:600,color:rem>0?"#FF832B":"#24A148"}}>{rem>0?rem.toLocaleString()+" L left":"Fully distributed"}</div>{lossBadges(p)}</div></div><div style={{height:4,borderRadius:2,background:"#E0E0E0",marginTop:6,overflow:"hidden"}}><div style={{height:"100%",borderRadius:2,background:pct>=100?"#24A148":P,width:Math.min(100,pct)+"%",transition:"width 0.3s"}}/></div></div>);})}
      </div>
      <div style={{background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",padding:18}}>
        <h4 style={{fontSize:14,fontWeight:700,marginBottom:12,display:"flex",alignItems:"center",gap:6}}><Send size={16} color="#8A3FFC"/>Recent Distributions</h4>
        {dieselDistributions.length===0?<div style={{padding:20,textAlign:"center",color:"#8D8D8D",fontSize:13}}>No distributions yet.</div>
        :dieselDistributions.slice(0,8).map(d=>(<div key={d.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"8px 0",borderBottom:"1px solid #F4F4F4"}}><div><div style={{fontSize:13,fontWeight:600}}>{d.storeLoc}</div><div style={{fontSize:11,color:"#8D8D8D"}}>{d.date}{d.notes?" - "+d.notes:""}</div></div><div style={{fontSize:13,fontWeight:700,color:P}}>{d.litres.toLocaleString()} L</div></div>))}
      </div>
    </div>)}
    {tab==="daily stock"&&!scopeStore&&<DailyStockTab checks={stockChecks||[]} setChecks={setStockChecks} loads={tankerLoads||[]} setLoads={setTankerLoads} losses={losses||[]} depotReady={depotReady} purchases={dieselPurchases} deliveries={dieselDistributions} readings={dieselReadings} transfers={dieselTransfers} generators={generators} baselines={genBaselines} locations={locations} canManage={canManage} isSuper={superUser} seeHistory={superUser||user?.role==="Audit"}/>}
    {tab==="watchtower"&&!scopeStore&&(()=>{
      const today30=new Date(Date.now()-30*864e5).toISOString().split("T")[0];
      const genName=(id)=>(generators||[]).find(g=>g.id===id)?.name||id;
      // Per-TANK chronological walk, a day at a time (a store's generators share one
      // tank): overnight gaps = yesterday's closing level minus today's implied opening
      const wtK=tankKeyFn(generators);
      const byTank={};dieselReadings.forEach(r=>{const k=r.tank||wtK(r.generatorId,r.storeLoc);const d=byTank[k]=byTank[k]||{};(d[r.date]=d[r.date]||[]).push(r);});
      // Transfers out per (tank, date) — moved diesel is accounted for, not "lost"
      const trMap={};(dieselTransfers||[]).forEach(t=>{if(t.sourceGenId||t.storeLoc){const kk=wtK(t.sourceGenId,t.storeLoc)+"|"+t.date;trMap[kk]=(trMap[kk]||0)+(t.litres||0);}});
      const gapsByStore={};const gapEvents=[];
      Object.entries(byTank).forEach(([k,days])=>{
        let prevClose=null;
        Object.keys(days).sort().forEach(d=>{
          const rs=days[d].slice().sort((a,b)=>String(a.createdAt||"").localeCompare(String(b.createdAt||"")));
          const lv=rs.filter(r=>r.dieselLevelActual!=null);const close=lv.length?lv[lv.length-1].dieselLevelActual:null;
          const cons=rs.filter(r=>r.consumptionLitres!=null);
          if(prevClose!=null&&close!=null&&cons.length){const r=rs[rs.length-1];
            const impliedOpen=close-rs.reduce((s,x)=>s+(x.dieselAdded||0),0)+cons.reduce((s,x)=>s+x.consumptionLitres,0)+(trMap[k+"|"+d]||0);
            const gap=prevClose-impliedOpen;
            if(gap>5){const s=gapsByStore[r.storeLoc]=gapsByStore[r.storeLoc]||{count:0,litres:0};s.count++;s.litres+=gap;gapEvents.push({store:r.storeLoc,gen:r.generatorId,date:d,litres:gap});}
          }
          if(close!=null)prevClose=close;
        });
      });
      // Per-store aggregation
      const stores={};
      dieselReadings.forEach(r=>{
        const s=stores[r.storeLoc]=stores[r.storeLoc]||{readings:0,flags:0,evaluated:0,round:0,consumed:0,added:0,rates:[],recent:0,recentPhoto:0};
        s.readings++;
        if(r.discrepancyLitres!=null)s.evaluated++;
        if(r.discrepancyFlag)s.flags++;
        if(r.consumptionLitres!=null&&r.consumptionLitres>0){s.consumed+=r.consumptionLitres;if(r.consumptionLitres%10===0)s.round++;}
        s.added+=(r.dieselAdded||0);
        // Measured rate: app-saved consumption_litres is hours x the usual rate,
        // so its rate never varies and every app-logging store looked like it
        // was copying numbers (the 12-point CV test below).
        if(r.hoursRun>0&&r.rateL>0)s.rates.push(r.rateL);
        if(r.date>=today30){s.recent++;if(r.genSource==="photo")s.recentPhoto++;}
      });
      (dieselDistributions||[]).forEach(d=>{const s=stores[d.storeLoc];if(s)s.sent=(s.sent||0)+(d.litres||0);});
      const scored=Object.entries(stores).map(([loc,s])=>{
        const flagRate=s.evaluated>0?s.flags/s.evaluated:0;
        const roundPct=s.consumed>0?s.round/Math.max(1,s.rates.length):0;
        const mean=s.rates.length?s.rates.reduce((a,b)=>a+b,0)/s.rates.length:0;
        const cv=s.rates.length>5&&mean>0?Math.sqrt(s.rates.reduce((a,b)=>a+(b-mean)**2,0)/s.rates.length)/mean:null;
        const sent=s.sent||0;const supplyGap=sent-s.added;const supplyGapPct=sent>0?supplyGap/sent:0;
        const gaps=gapsByStore[loc]||{count:0,litres:0};
        const photoRate=s.recent>0?s.recentPhoto/s.recent:null;
        // Risk components (transparent weights, cap 100)
        const cFlag=Math.min(30,Math.round(flagRate*60));
        const cSupply=sent>0?Math.min(25,Math.round(Math.max(0,supplyGapPct)*50)):0;
        const cPencil=Math.min(20,(cv!=null&&cv<0.05?12:0)+(roundPct>=0.7?8:roundPct>=0.5?4:0));
        const cGap=Math.min(15,gaps.count*3);
        const cPhoto=photoRate!=null?Math.round((1-photoRate)*10):0;
        const risk=Math.min(100,cFlag+cSupply+cPencil+cGap+cPhoto);
        return{loc,...s,flagRate,roundPct,cv,sent,supplyGap,gaps,photoRate,risk,parts:{cFlag,cSupply,cPencil,cGap,cPhoto}};
      }).sort((a,b)=>b.risk-a.risk);
      const riskColor=(r)=>r>=60?"#DA1E28":r>=30?"#FF832B":"#24A148";
      const riskLabel=(r)=>r>=60?"High":r>=30?"Medium":"Low";
      const sel=wtStore?scored.find(s=>s.loc===wtStore):null;
      const selEvents=sel?[
        ...dieselReadings.filter(r=>r.storeLoc===sel.loc&&r.discrepancyFlag).map(r=>({date:r.date,gen:genName(r.generatorId),type:"Discrepancy",detail:(r.discrepancyLitres>0?"+":"")+r.discrepancyLitres+" L vs expected"})),
        ...gapEvents.filter(g=>g.store===sel.loc).map(g=>({date:g.date,gen:genName(g.gen),type:"Overnight loss",detail:g.litres.toFixed(0)+" L missing before opening"})),
      ].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,15):[];
      const anyEvaluated=scored.some(s=>s.evaluated>0);
      return(<div>
        {!anyEvaluated&&<div style={{padding:"12px 16px",borderRadius:10,background:"#FFF8E1",border:"1px solid #FFE082",color:"#F57F17",fontSize:12,fontWeight:500,marginBottom:14,display:"flex",alignItems:"center",gap:8}}><AlertTriangle size={15}/>No readings have been evaluated against baselines yet. Run <code style={{background:"#fff",padding:"1px 6px",borderRadius:4}}>py scripts\backfill_discrepancy_flags.py --apply</code> to score the imported history.</div>}
        <div style={{display:"grid",gridTemplateColumns:isMob()?"1fr 1fr":"repeat(4,1fr)",gap:12,marginBottom:14}}>
          <Kpi icon={Shield} label="Stores Monitored" value={scored.length}/>
          <Kpi icon={AlertTriangle} label="High Risk" value={scored.filter(s=>s.risk>=60).length} accent="#DA1E28"/>
          <Kpi icon={TrendingDown} label="Supply Gap" value={scored.reduce((a,s)=>a+Math.max(0,s.supplyGap),0).toLocaleString()+" L"} sub="Sent but never tanked"/>
          <Kpi icon={Droplet} label="Overnight Losses" value={gapEvents.reduce((a,g)=>a+g.litres,0).toFixed(0)+" L"} sub={gapEvents.length+" events"}/>
        </div>
        <div style={{background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",overflow:"hidden",marginBottom:14}}>
          <div style={{padding:"14px 20px",borderBottom:"1px solid #E8ECF1",display:"flex",justifyContent:"space-between",alignItems:"center"}}><h4 style={{fontSize:14,fontWeight:700,margin:0,display:"flex",alignItems:"center",gap:6}}><Shield size={16} color={P}/>Store Risk Ranking</h4><div style={{fontSize:11,color:"#8D8D8D"}}>Click a row for details</div></div>
          <div style={{overflow:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",minWidth:860}}><thead><tr style={{background:"#F4F4F4"}}>{["Store","Risk","Flagged","Supply Sent","Tanked","Gap (L)","Overnight","Round #s","Rate CV","Photo %"].map(h=>(<th key={h} style={{...th,whiteSpace:"nowrap"}}>{h}</th>))}</tr></thead>
          <tbody>{scored.map(s=>(<tr key={s.loc} onClick={()=>setWtStore(wtStore===s.loc?null:s.loc)} style={{cursor:"pointer",background:wtStore===s.loc?"#F8FAFF":s.risk>=60?"#FFF8F8":"",borderBottom:"1px solid #F4F4F4"}}>
            <td style={{...tc,fontWeight:600}}>{s.loc}</td>
            <td style={tc}><span style={{padding:"3px 12px",borderRadius:10,fontSize:11,fontWeight:700,background:riskColor(s.risk)+"22",color:riskColor(s.risk)}}>{s.risk} {riskLabel(s.risk)}</span></td>
            <td style={tc}>{s.evaluated>0?s.flags+"/"+s.evaluated+" ("+Math.round(s.flagRate*100)+"%)":<span style={{color:"#8D8D8D"}}>not evaluated</span>}</td>
            <td style={tc}>{s.sent?s.sent.toLocaleString()+" L":"-"}</td>
            <td style={tc}>{s.added?s.added.toLocaleString()+" L":"-"}</td>
            <td style={{...tc,fontWeight:600,color:s.sent&&s.supplyGap>s.sent*0.1?"#DA1E28":"#161616"}}>{s.sent?(s.supplyGap>0?s.supplyGap.toLocaleString():"0"):"-"}</td>
            <td style={tc}>{s.gaps.count>0?<span style={{color:"#DA1E28",fontWeight:600}}>{s.gaps.count}x ({s.gaps.litres.toFixed(0)} L)</span>:"-"}</td>
            <td style={tc}>{s.rates.length?Math.round(s.roundPct*100)+"%":"-"}</td>
            <td style={tc}>{s.cv!=null?<span style={{color:s.cv<0.05?"#DA1E28":"#161616",fontWeight:s.cv<0.05?700:400}}>{s.cv.toFixed(2)}{s.cv<0.05?" too perfect":""}</span>:"-"}</td>
            <td style={tc}>{s.photoRate!=null?Math.round(s.photoRate*100)+"%":<span style={{color:"#8D8D8D"}}>no recent</span>}</td>
          </tr>))}</tbody></table></div>
        </div>
        {sel&&<div style={{background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",overflow:"hidden"}}>
          <div style={{padding:"14px 20px",borderBottom:"1px solid #E8ECF1",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <h4 style={{fontSize:14,fontWeight:700,margin:0}}>{sel.loc} — risk breakdown</h4>
            <div style={{fontSize:11,color:"#8D8D8D"}}>Flags {sel.parts.cFlag}/30 · Supply {sel.parts.cSupply}/25 · Pencil-whip {sel.parts.cPencil}/20 · Overnight {sel.parts.cGap}/15 · No-photo {sel.parts.cPhoto}/10</div>
          </div>
          {selEvents.length===0?<div style={{padding:24,textAlign:"center",color:"#8D8D8D",fontSize:13}}>No individual suspicious events recorded for this store yet.</div>
          :<table style={{width:"100%",borderCollapse:"collapse"}}><thead><tr style={{background:"#FFF1F1"}}>{["Date","Generator","Type","Detail"].map(h=>(<th key={h} style={{...th,color:"#DA1E28"}}>{h}</th>))}</tr></thead>
          <tbody>{selEvents.map((e,i)=>(<tr key={i} style={{borderBottom:"1px solid #F4F4F4"}}><td style={tc}>{e.date}</td><td style={tc}>{e.gen}</td><td style={{...tc,fontWeight:600,color:e.type==="Overnight loss"?"#DA1E28":"#FF832B"}}>{e.type}</td><td style={tc}>{e.detail}</td></tr>))}</tbody></table>}
        </div>}
      </div>);
    })()}
    {tab==="nepa supply"&&!scopeStore&&<NepaSupplyTab supply={nepaSupply||[]} setSupply={setNepaSupply} ready={!!nepaSupplyReady} locations={locations} canManage={canManage} isSuper={user?.role==="Super Admin"}/>}
    {tab==="compliance"&&(()=>{
      const [cy,cm]=cmpMonth.split("-").map(Number);
      const daysInMonth=new Date(cy,cm,0).getDate();
      const todayStr=new Date().toISOString().split("T")[0];
      const byStore={};
      dieselReadings.forEach(r=>{const s=byStore[r.storeLoc]=byStore[r.storeLoc]||{dates:new Set(),first:r.date};s.dates.add(r.date);if(r.date<s.first)s.first=r.date;});
      const storesList=Object.keys(byStore).sort();
      const shift=(dir)=>{const d=new Date(cy,cm-1+dir,1);setCmpMonth(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`);};
      const monthLabel=new Date(cy,cm-1,1).toLocaleDateString("en",{month:"long",year:"numeric"});
      const cellFor=(s,d)=>{
        const dateStr=`${cmpMonth}-${String(d).padStart(2,"0")}`;
        if(dateStr>todayStr||dateStr<s.first)return{bg:"#F4F4F4",t:""};         // future / before store started
        return s.dates.has(dateStr)?{bg:"#24A148",t:"Logged"}:{bg:"#FFB3B8",t:"Missed"};
      };
      const rows=storesList.map(loc=>{
        const s=byStore[loc];let logged=0,expected=0;
        for(let d=1;d<=daysInMonth;d++){const dateStr=`${cmpMonth}-${String(d).padStart(2,"0")}`;if(dateStr<=todayStr&&dateStr>=s.first){expected++;if(s.dates.has(dateStr))logged++;}}
        return{loc,s,logged,expected,pct:expected>0?logged/expected*100:null};
      });
      return(<div style={{background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",overflow:"hidden"}}>
        <div style={{padding:"14px 20px",borderBottom:"1px solid #E8ECF1",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:8}}>
          <h4 style={{fontSize:14,fontWeight:700,margin:0,display:"flex",alignItems:"center",gap:6}}><Calendar size={16} color={P}/>Daily Logging Compliance</h4>
          <div style={{display:"flex",alignItems:"center",gap:8}}>
            <button onClick={()=>shift(-1)} style={{padding:"5px 10px",borderRadius:7,border:"1.5px solid #E0E0E0",background:"#fff",cursor:"pointer"}}><ChevronLeft size={14}/></button>
            <span style={{fontSize:13,fontWeight:700,minWidth:130,textAlign:"center"}}>{monthLabel}</span>
            <button onClick={()=>shift(1)} style={{padding:"5px 10px",borderRadius:7,border:"1.5px solid #E0E0E0",background:"#fff",cursor:"pointer"}}><ChevronRight size={14}/></button>
          </div>
          <div style={{display:"flex",gap:12,fontSize:11,color:"#525252"}}>
            <span style={{display:"flex",alignItems:"center",gap:4}}><span style={{width:10,height:10,borderRadius:3,background:"#24A148",display:"inline-block"}}/>Logged</span>
            <span style={{display:"flex",alignItems:"center",gap:4}}><span style={{width:10,height:10,borderRadius:3,background:"#FFB3B8",display:"inline-block"}}/>Missed</span>
            <span style={{display:"flex",alignItems:"center",gap:4}}><span style={{width:10,height:10,borderRadius:3,background:"#F4F4F4",border:"1px solid #E0E0E0",display:"inline-block"}}/>N/A</span>
          </div>
        </div>
        {storesList.length===0?<div style={{padding:30,textAlign:"center",color:"#8D8D8D",fontSize:13}}>No diesel readings yet.</div>
        :<div style={{overflow:"auto",padding:"12px 16px"}}><table style={{borderCollapse:"separate",borderSpacing:2}}>
          <thead><tr><th style={{...th,padding:"4px 8px",textAlign:"left",position:"sticky",left:0,background:"#fff"}}>Store</th>{[...Array(daysInMonth)].map((_,i)=>(<th key={i} style={{fontSize:9,color:"#8D8D8D",fontWeight:600,padding:"0 1px",minWidth:18,textAlign:"center"}}>{i+1}</th>))}<th style={{...th,padding:"4px 8px"}}>%</th></tr></thead>
          <tbody>{rows.map(({loc,s,logged,expected,pct})=>(<tr key={loc}>
            <td style={{fontSize:12,fontWeight:600,padding:"3px 8px",whiteSpace:"nowrap",position:"sticky",left:0,background:"#fff"}}>{loc}</td>
            {[...Array(daysInMonth)].map((_,i)=>{const c=cellFor(s,i+1);return(<td key={i} title={`${cmpMonth}-${String(i+1).padStart(2,"0")}${c.t?" — "+c.t:""}`} style={{width:18,height:18,borderRadius:4,background:c.bg,padding:0}}/>);})}
            <td style={{fontSize:11,fontWeight:700,padding:"3px 8px",textAlign:"center",color:pct==null?"#8D8D8D":pct>=90?"#24A148":pct>=60?"#FF832B":"#DA1E28"}}>{pct==null?"-":Math.round(pct)+"%"}</td>
          </tr>))}</tbody>
        </table></div>}
      </div>);
    })()}
    {tab==="transfers"&&(()=>{
      const list=[...dieselTransfers].sort((a,b)=>b.date.localeCompare(a.date));
      const totalL=list.reduce((s,t)=>s+(t.litres||0),0);
      const toVeh=list.filter(t=>t.destType==="vehicle").reduce((s,t)=>s+(t.litres||0),0);
      const toOven=list.filter(t=>t.destType==="oven").reduce((s,t)=>s+(t.litres||0),0);
      const toStores=list.filter(t=>t.destType==="store").reduce((s,t)=>s+(t.litres||0),0);
      const waiting=list.filter(t=>t.destType==="store"&&!t.confirmed);
      const nameOf=(id)=>(generators||[]).find(g=>g.id===id)?.name||(vehicles||[]).find(v=>v.id===id)?.name||id;
      return(<div>
        <div style={{display:"grid",gridTemplateColumns:isMob()?"1fr 1fr":"repeat(4,1fr)",gap:12,marginBottom:14}}>
          <Kpi icon={Send} label="Transfers" value={list.length}/>
          <Kpi icon={Droplet} label="Total Moved" value={totalL.toLocaleString()+" L"}/>
          <Kpi icon={Truck} label="To Vehicles" value={toVeh.toLocaleString()+" L"}/>
          <Kpi icon={Package} label="To Ovens" value={toOven.toLocaleString()+" L"} sub={toStores?"Between stores: "+toStores.toLocaleString()+" L"+(waiting.length?" ("+waiting.length+" waiting)":""):"Bakeries"}/>
        </div>
        <div style={{background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",overflow:"hidden"}}>
          <div style={{padding:"14px 20px",borderBottom:"1px solid #E8ECF1",display:"flex",justifyContent:"space-between",alignItems:"center"}}><h4 style={{fontSize:14,fontWeight:700,margin:0}}>Diesel Transfers</h4><div style={{fontSize:11,color:"#8D8D8D"}}>Recorded in the Diesel Log → Transfer Diesel tab. Excluded from generator consumption.</div></div>
          {list.length===0?<div style={{padding:30,textAlign:"center",color:"#8D8D8D",fontSize:13}}>No transfers recorded yet.</div>
          :<div style={{overflow:"auto",maxHeight:"60vh"}}><table style={{width:"100%",borderCollapse:"collapse",minWidth:700}}><thead><tr style={{background:"#F4F4F4"}}>{["Date","Store","From","To","Litres","Notes",""].map(h=>(<th key={h} style={{...th,position:"sticky",top:0,background:"#F4F4F4",zIndex:1}}>{h}</th>))}</tr></thead>
          <tbody>{list.slice(0,300).map(t=>(<tr key={t.id} style={{borderBottom:"1px solid #F4F4F4"}}>
            <td style={{...tc,whiteSpace:"nowrap"}}>{t.date}</td>
            <td style={{...tc,fontWeight:600}}>{t.storeLoc}</td>
            <td style={tc}>{t.sourceGenId?nameOf(t.sourceGenId):"Store tank"}</td>
            <td style={tc}>{t.destType==="store"&&<div style={{fontSize:10,fontWeight:700,marginBottom:2,color:t.confirmed?"#24A148":"#B45309"}}>{t.confirmed?"Accepted by "+t.destStore+(t.receivedDate?" on "+t.receivedDate:"")+(activeTanks(t.destStore,generators,dieselReadings).length>1?" - into "+nameOf(transferTankOf(t,generators)):""):"Waiting for "+t.destStore+" to accept"}</div>}<span style={{display:"inline-flex",alignItems:"center",gap:6}}>{t.destLabel||nameOf(t.destId)||"-"}<span style={{fontSize:9,fontWeight:700,padding:"2px 6px",borderRadius:4,background:t.destType==="vehicle"?"#D0E2FF":t.destType==="oven"?"#EDE7F6":"#F4F4F4",color:t.destType==="vehicle"?P:t.destType==="oven"?"#8B5CF6":"#525252"}}>{(t.destType||"other").toUpperCase()}</span></span></td>
            <td style={{...tc,fontWeight:700,color:"#FF832B"}}>{t.litres.toLocaleString()} L</td>
            <td style={{...tc,fontSize:11,color:"#8D8D8D",maxWidth:200}}>{t.notes||""}</td>
            <td style={tc}>{canManage&&<button onClick={async()=>{if(!confirm("Delete this transfer?"))return;try{await db.deleteDieselTransfer(t.id);setDieselTransfers(prev=>prev.filter(x=>x.id!==t.id));}catch(e){alert("Error: "+e.message);}}} style={{padding:"4px 8px",borderRadius:5,border:"1px solid #E0E0E0",background:"#fff",cursor:"pointer"}}><Trash2 size={12} color="#DA1E28"/></button>}</td>
          </tr>))}</tbody></table></div>}
        </div>
      </div>);
    })()}
    {tab==="purchases"&&(<div style={{background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",overflow:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",minWidth:880}}><thead><tr style={{background:"#F4F4F4"}}>{["Date","Supplier","Paid (L)","Received (L)","Excess","Price/L","Total Cost","Distributed","Remaining",""].map(h=>(<th key={h} style={{...th,whiteSpace:"nowrap"}}>{h}</th>))}</tr></thead><tbody>{dieselPurchases.length===0?<tr><td colSpan={10} style={{...tc,textAlign:"center",color:"#8D8D8D",padding:30}}>No purchases recorded yet</td></tr>:dieselPurchases.map(p=>{const adj=isAdj(p);const dist=purchaseDistributed(p.id);const recv=receivedOf(p);const rem=recv-dist;const exc=recv-p.litres;
      if(adj)return(<tr key={p.id} style={{background:"#FFF8F0"}}><td style={{...tc,whiteSpace:"nowrap"}}>{p.date}</td><td style={{...tc,fontWeight:600}}><span style={{display:"inline-flex",alignItems:"center",gap:6}}>Stock reconciliation<span style={{fontSize:9,fontWeight:700,padding:"2px 6px",borderRadius:4,background:"#FFE8D6",color:"#FF832B"}}>ADJUSTMENT</span></span></td><td style={{...tc,color:"#8D8D8D"}} colSpan={4}>{p.notes||"Physical stock take baseline"}</td><td style={tc}>—</td><td style={{...tc,fontWeight:600,color:p.litres>=0?"#24A148":"#DA1E28"}}>{p.litres>=0?"+":""}{p.litres.toLocaleString()} L</td><td style={tc}>—</td><td style={{...tc,fontSize:11,color:"#8D8D8D"}} title="Stock reconciliations are permanent. To correct one, record a new stock take.">permanent</td></tr>);
      return(<tr key={p.id}><td style={{...tc,whiteSpace:"nowrap"}}>{p.date}</td><td style={{...tc,fontWeight:600}}>{p.supplier}{isDirect(p)&&<div style={{fontSize:10,fontWeight:600,color:"#FF832B"}}>straight to stores</div>}{p.destination==="tanker"&&<div style={{fontSize:10,fontWeight:600,color:"#8A3FFC"}}>into the diesel tanker</div>}</td><td style={tc}>{p.litres.toLocaleString()}</td><td style={tc}>{p.litresReceived!=null?recv.toLocaleString():<span style={{color:"#8D8D8D"}}>{recv.toLocaleString()}</span>}</td><td style={tc}>{exc>0?<span style={{color:"#24A148",fontWeight:600}}>+{exc.toLocaleString()}</span>:exc<0?<span style={{color:"#DA1E28",fontWeight:600}}>{exc.toLocaleString()}</span>:"—"}</td><td style={tc}>{p.pricePerL>0?fmt(p.pricePerL):<span style={{color:"#8D8D8D"}}>no price</span>}</td><td style={{...tc,fontWeight:600}}>{p.pricePerL>0?fmt(p.litres*p.pricePerL):"—"}</td><td style={tc}>{dist.toLocaleString()} L</td><td style={tc}><span style={{fontWeight:600,color:rem>0?"#FF832B":"#24A148"}}>{rem.toLocaleString()} L</span>{lossBadges(p)}</td><td style={tc}>{canManage&&<div style={{display:"flex",gap:4}}>{rem>0&&<button onClick={()=>{const dir=isDirect(p);setDistSource(dir?"direct":"tanker");setDistPurchaseId(dir?p.id:null);setDistAuto(!dir);setDf({date:today,storeLoc:"",litres:dir?String(rem):"",notes:""});setShowDistribute(true);}} style={{padding:"4px 10px",borderRadius:5,border:"1px solid "+P,background:"#D0E2FF",cursor:"pointer",fontSize:11,fontWeight:600,color:P}}>Distribute</button>}<button onClick={()=>setEditPurchase({id:p.id,date:p.date,supplier:p.supplier||"",litres:String(p.litres),litresReceived:p.litresReceived!=null?String(p.litresReceived):"",pricePerL:p.pricePerL?String(p.pricePerL):"",dest:p.destination,locked:!superUser&&lock.purchase(p)})} style={{padding:"4px 8px",borderRadius:5,border:"1px solid #E0E0E0",background:"#fff",cursor:"pointer"}}><Pencil size={12} color="#525252"/></button>{!superUser&&lock.purchase(p)?lockTag:<button onClick={()=>handleDeletePurchase(p.id)} style={{padding:"4px 8px",borderRadius:5,border:"1px solid #E0E0E0",background:"#fff",cursor:"pointer"}}><Trash2 size={12} color="#DA1E28"/></button>}</div>}</td></tr>);})}</tbody></table></div>)}
    {tab==="distributions"&&(<div style={{background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",overflow:"hidden"}}><table style={{width:"100%",borderCollapse:"collapse"}}><thead><tr style={{background:"#F4F4F4"}}>{["Date","Store","Litres","Source Purchase","Notes","Status","Actions"].map(h=>(<th key={h} style={th}>{h}</th>))}</tr></thead><tbody>{dieselDistributions.length===0?<tr><td colSpan={7} style={{...tc,textAlign:"center",color:"#8D8D8D",padding:30}}>No distributions recorded yet</td></tr>:dieselDistributions.map(d=>{const p=dieselPurchases.find(x=>x.id===d.purchaseId);return(<tr key={d.id}><td style={tc}>{d.date}</td><td style={{...tc,fontWeight:600}}>{d.storeLoc}</td><td style={{...tc,fontWeight:600,color:P}}>{d.litres.toLocaleString()} L</td><td style={tc}>{(()=>{const ps=alloc.parts[d.id]||[],un=alloc.uncovered[d.id]||0;if(ps.length<2&&!un)return p?p.supplier+" ("+p.date+")":"\u2014";const nm=id=>{const q=dieselPurchases.find(x=>x.id===id);return q?q.supplier+" ("+q.date+")":"?";};
        return(<div>{ps.map(x=>(<div key={x.purchaseId} style={{whiteSpace:"nowrap"}}>{nm(x.purchaseId)} <span style={{color:"#8D8D8D"}}>{Math.round(x.litres).toLocaleString()} L</span></div>))}{un>0&&<div title="More diesel left the diesel tanker than the purchases loaded into it by this date can cover" style={{color:"#B45309",whiteSpace:"nowrap"}}>{Math.round(un).toLocaleString()} L not from a purchase</div>}</div>);})()}</td><td style={tc}>{d.notes||"\u2014"}</td><td style={tc}><Badge label={d.confirmed?"Confirmed":"Pending"}/></td><td style={tc}>{canManage&&(!superUser&&lock.delivery(d)?lockTag:<div style={{display:"flex",gap:4}}><button onClick={()=>setEditDist({...d})} style={{padding:"4px 10px",borderRadius:5,border:"1px solid "+P,background:"#D0E2FF",cursor:"pointer",fontSize:11,fontWeight:600,color:P}}>Edit</button><button onClick={()=>handleDeleteDistribution(d.id)} style={{padding:"4px 8px",borderRadius:5,border:"1px solid #E0E0E0",background:"#fff",cursor:"pointer"}}><Trash2 size={12} color="#DA1E28"/></button></div>)}</td></tr>);})}</tbody></table></div>)}
    {tab==="stores"&&(<div style={{background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",overflow:"hidden"}}><table style={{width:"100%",borderCollapse:"collapse"}}><thead><tr style={{background:"#F4F4F4"}}>{["Store","Received (L)","Consumed (L)","Balance (L)","Distributions"].map(h=>(<th key={h} style={th}>{h}</th>))}</tr></thead><tbody>{storeStats.length===0?<tr><td colSpan={5} style={{...tc,textAlign:"center",color:"#8D8D8D",padding:30}}>No store data yet</td></tr>:storeStats.map(s=>(<tr key={s.loc}><td style={{...tc,fontWeight:600}}>{s.loc}</td><td style={{...tc,color:P,fontWeight:600}}>{s.received.toLocaleString()} L</td><td style={tc}>{s.consumed.toLocaleString()} L</td><td style={tc}><span style={{fontWeight:600,color:s.balance>=0?"#24A148":"#DA1E28"}}>{s.balance.toLocaleString()} L</span></td><td style={tc}>{s.distCount}</td></tr>))}</tbody></table></div>)}
    {tab==="baselines"&&(<div style={{background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",overflow:"hidden"}}>
      <div style={{padding:"16px 20px",borderBottom:"1px solid #E8ECF1",display:"flex",justifyContent:"space-between",alignItems:"center"}}><h4 style={{fontSize:14,fontWeight:700,margin:0}}>Generator Baselines</h4><div style={{fontSize:11,color:"#8D8D8D"}}>Auto-learned from staff readings</div></div>
      {(generators||[]).length===0?<div style={{padding:30,textAlign:"center",color:"#8D8D8D",fontSize:13}}>No generators found</div>
      :<table style={{width:"100%",borderCollapse:"collapse"}}><thead><tr style={{background:"#F4F4F4"}}>{["Generator","Location","Avg L/hr","Min","Max","Readings","Threshold %",""].map(h=>(<th key={h} style={th}>{h}</th>))}</tr></thead>
      <tbody>{(generators||[]).map(g=>{const bl=genBaselines?.find(b=>b.generator_id===g.id);return(<tr key={g.id}><td style={{...tc,fontWeight:600}}>{g.name}</td><td style={tc}>{g.loc||"—"}</td><td style={{...tc,fontWeight:700,color:bl?.avg_litres_per_hour?P:"#8D8D8D"}}>{isKhGen(g)?"Checked month by month":bl?.avg_litres_per_hour?bl.avg_litres_per_hour.toFixed(2)+" L/hr":"No data"}</td><td style={tc}>{bl?.min_rate?bl.min_rate.toFixed(2):"-"}</td><td style={tc}>{bl?.max_rate?bl.max_rate.toFixed(2):"-"}</td><td style={tc}>{bl?.baseline_readings_count||0}</td><td style={tc}><input type="number" disabled={!canManage} value={bl?.threshold_pct||20} onChange={async(e)=>{const val=parseFloat(e.target.value);if(isNaN(val)||val<1)return;try{const upserted=await db.upsertGeneratorBaseline({generator_id:g.id,avg_litres_per_hour:bl?.avg_litres_per_hour||null,baseline_readings_count:bl?.baseline_readings_count||0,last_calculated:bl?.last_calculated||null,min_rate:bl?.min_rate||null,max_rate:bl?.max_rate||null,threshold_pct:val});if(upserted)setGenBaselines(prev=>{const filtered=prev.filter(b=>b.generator_id!==g.id);return[...filtered,upserted];});}catch(err){alert("Error: "+err.message);}}} style={{width:60,padding:"4px 6px",borderRadius:5,border:"1px solid #E0E0E0",fontSize:12,textAlign:"center"}}/></td><td style={tc}>{bl?.baseline_readings_count>0&&<button onClick={async()=>{if(!confirm("Reset baseline for "+g.name+"? This clears the learned rate."))return;try{const upserted=await db.upsertGeneratorBaseline({generator_id:g.id,avg_litres_per_hour:null,baseline_readings_count:0,last_calculated:null,min_rate:null,max_rate:null,threshold_pct:bl?.threshold_pct||20});if(upserted)setGenBaselines(prev=>{const filtered=prev.filter(b=>b.generator_id!==g.id);return[...filtered,upserted];});}catch(err){alert("Error: "+err.message);}}} style={{padding:"4px 10px",borderRadius:5,border:"1px solid #E0E0E0",background:"#fff",cursor:"pointer",fontSize:11,color:"#DA1E28",fontWeight:600}}>Reset</button>}</td></tr>);})}</tbody></table>}
    </div>)}
    {tab==="discrepancies"&&(()=>{
      // Plain-English view of flagged readings. Each flag becomes a sentence:
      // "ran X hours, should use about Y L, but Z L left the tank".
      // gap = stored discrepancy_litres = actual level - expected level, so a
      // NEGATIVE gap means the tank fell further than the hours explain (used
      // MORE -- the direction that matters); positive means used LESS.
      // used = expected - gap keeps every sentence arithmetically consistent.
      const cutoff=dscPeriod?new Date(Date.now()-dscPeriod*864e5).toISOString().slice(0,10):"";
      const gName=(id)=>(generators||[]).find(x=>x.id===id)?.name||id;
      const nd=(d)=>new Date(d+"T00:00:00").toLocaleDateString("en-GB",{day:"numeric",month:"short",year:dscPeriod&&dscPeriod<=90?undefined:"numeric"});
      const L=(n)=>Math.round(n).toLocaleString()+" L";
      const hrsTxt=(h)=>h<1?`${Math.round(h*60)} minutes`:`${h.toFixed(1)} hours`;
      const items=dieselReadings.filter(r=>r.discrepancyFlag&&(!cutoff||r.date>=cutoff)&&(!dscStore||r.storeLoc===dscStore)).map(r=>{
        const bl=genBaselines?.find(b=>b.generator_id===r.generatorId);const rate=bl?.avg_litres_per_hour??null;
        const h=r.hoursRun||0;const gap=r.discrepancyLitres||0;
        const exp=rate!=null?h*rate:null;const used=exp!=null?Math.max(0,exp-gap):null;
        const tx=(dieselTransfers||[]).filter(t=>t.date===r.date&&(t.sourceGenId===r.generatorId||(!t.sourceGenId&&t.storeLoc===r.storeLoc))).reduce((s2,t)=>s2+(t.litres||0),0);
        const kind=!hoursOk(r)?"meter":gap<0?"more":"less";
        let text;
        if(kind==="meter")text=`The hour meter numbers don't make sense (${r.hoursRun!=null?r.hoursRun.toLocaleString(undefined,{maximumFractionDigits:1}):"?"} hours in one day), so this day can't be judged. The meter reading was probably typed wrong.`;
        else if(exp==null)text=`${L(Math.abs(gap))} ${kind==="more"?"more":"less"} diesel left the tank than expected.`;
        else if(kind==="more")text=`The generator ran ${hrsTxt(h)}. At its usual ${rate.toFixed(1)} L an hour that should use about ${L(exp)}, but ${L(used)} went out of the tank${tx>0?` (not counting ${L(tx)} moved to vehicles/oven)`:""}. That is ${L(-gap)} more than it should have used.`;
        else text=`The generator ran ${hrsTxt(h)}, which should use about ${L(exp)}, but only ${L(used)} went out of the tank${tx>0?` (after ${L(tx)} moved out)`:""}. That is ${L(gap)} less than expected. Usually the hour meter or tank level was read wrong, or a top-up wasn't recorded. Not a theft sign.`;
        return{r,kind,gap,text,gen:gName(r.generatorId)};
      }).sort((a,b)=>b.r.date.localeCompare(a.r.date));
      const more=items.filter(i=>i.kind==="more"),less=items.filter(i=>i.kind==="less"),meter=items.filter(i=>i.kind==="meter");
      const extraTotal=more.reduce((s2,i)=>s2-i.gap,0);
      const byStore={};more.forEach(i=>{const o=byStore[i.r.storeLoc]=byStore[i.r.storeLoc]||{store:i.r.storeLoc,n:0,extra:0,big:null};o.n++;o.extra-=i.gap;if(!o.big||-i.gap>-o.big.gap)o.big=i;});
      const stores=Object.values(byStore).sort((a,b)=>b.extra-a.extra);
      const periodTxt=dscPeriod?`in the last ${dscPeriod} days`:"in all records";
      const openRow=(r)=>setDscRow({...r,openLevel:(rdPrev[r.id]||{}).prevLevel});
      const pill=(on)=>({padding:"7px 14px",borderRadius:8,border:"1.5px solid "+(on?P:"#E0E0E0"),background:on?"#D0E2FF":"#fff",color:on?P:"#525252",fontSize:12,fontWeight:600,cursor:"pointer"});
      const multiGen=(loc)=>(generators||[]).filter(g=>g.loc===loc&&g.assetType!=="oven").length>1;
      const item=(i)=>(<div key={i.r.id} onClick={()=>openRow(i.r)} title="Click for the full breakdown" style={{padding:"12px 16px",borderBottom:"1px solid #F4F4F4",cursor:"pointer",display:"flex",gap:14,alignItems:"flex-start"}}>
        <div style={{minWidth:isMob()?70:110}}><div style={{fontSize:13,fontWeight:700}}>{i.r.storeLoc}</div><div style={{fontSize:11,color:"#8D8D8D"}}>{nd(i.r.date)}</div></div>
        <div style={{flex:1,fontSize:13,lineHeight:1.5,color:"#262626"}}>{i.text}{multiGen(i.r.storeLoc)&&<span style={{color:"#8D8D8D"}}> ({i.gen})</span>}</div>
        {i.kind!=="meter"&&<div style={{whiteSpace:"nowrap",fontSize:12,fontWeight:700,padding:"3px 10px",borderRadius:10,background:i.kind==="more"?"#FFF1F1":"#EDF5FF",color:i.kind==="more"?"#DA1E28":"#0043CE"}}>{i.kind==="more"?"+":"−"}{L(Math.abs(i.gap))}</div>}
      </div>);
      const box={background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",overflow:"hidden",marginBottom:14};
      const sumS={padding:"14px 18px",cursor:"pointer",fontSize:14,fontWeight:700};
      return(<div>
        <div style={{...box,padding:16,display:"flex",gap:10,flexWrap:"wrap",alignItems:"center"}}>
          {[[7,"Last 7 days"],[30,"Last 30 days"],[90,"Last 90 days"],[0,"All time"]].map(([d,l])=>(<button key={d} onClick={()=>setDscPeriod(d)} style={pill(dscPeriod===d)}>{l}</button>))}
          <div style={{flex:1}}/>
          <select style={{...inp,width:isMob()?"100%":200}} value={dscStore} onChange={e=>setDscStore(e.target.value)}><option value="">All stores</option>{(locations||[]).map(l=>(<option key={l} value={l}>{l}</option>))}</select>
        </div>
        <div style={{...box,padding:"16px 20px",fontSize:14,lineHeight:1.6}}>
          {more.length===0?<><b style={{color:"#24A148"}}>Nothing to worry about {periodTxt}.</b> No generator{dscStore?" at "+dscStore:""} used more diesel than its running hours explain.</>
          :<><b>{dscStore||(stores.length===1?stores[0].store:stores.length+" stores")}</b> used more diesel than {dscStore||stores.length===1?"it":"they"} should have on <b style={{color:"#DA1E28"}}>{more.length} day{more.length>1?"s":""}</b> {periodTxt}, <b style={{color:"#DA1E28"}}>{L(extraTotal)} extra</b> in total. These are the ones to check: ask the store where the diesel went (a transfer that wasn't logged, a leak, or diesel taken out).</>}
          {(less.length>0||meter.length>0)&&<div style={{fontSize:12.5,color:"#6F6F6F",marginTop:6}}>{less.length>0&&<>{less.length} day{less.length>1?"s":""} used <i>less</i> than expected (usually a reading mistake, not theft). </>}{meter.length>0&&<>{meter.length} day{meter.length>1?"s have":" has"} hour-meter numbers that don't make sense and can't be judged.</>}</div>}
        </div>
        {stores.length>1&&<div style={box}>
          <div style={{padding:"14px 18px",borderBottom:"1px solid #E8ECF1",fontSize:14,fontWeight:700}}>Which stores to look at first</div>
          {stores.map(o=>(<div key={o.store} onClick={()=>setDscStore(o.store)} title="Show only this store" style={{padding:"10px 18px",borderBottom:"1px solid #F4F4F4",fontSize:13,lineHeight:1.5,cursor:"pointer",display:"flex",gap:12,alignItems:"center"}}>
            <div style={{flex:1}}><b>{o.store}</b> used too much on {o.n} day{o.n>1?"s":""}, <b style={{color:"#DA1E28"}}>{L(o.extra)} extra</b> in total. Biggest: {L(-o.big.gap)} on {nd(o.big.r.date)}.</div>
            {!isMob()&&<div style={{width:120,height:8,borderRadius:4,background:"#F4F4F4",overflow:"hidden"}}><div style={{width:Math.max(4,o.extra/stores[0].extra*100)+"%",height:"100%",background:"#DA1E28"}}/></div>}
          </div>))}
        </div>}
        {more.length>0&&<div style={box}>
          <div style={{padding:"14px 18px",borderBottom:"1px solid #E8ECF1",fontSize:14,fontWeight:700,color:"#DA1E28",display:"flex",alignItems:"center",gap:6}}><AlertTriangle size={16}/>Used more diesel than it should ({more.length})</div>
          {more.slice(0,100).map(item)}
          {more.length>100&&<div style={{padding:12,fontSize:12,color:"#8D8D8D",textAlign:"center"}}>Showing the latest 100. Pick a store or a shorter period to see the rest.</div>}
        </div>}
        {less.length>0&&<details style={box}><summary style={sumS}>Used less than expected ({less.length}) <span style={{fontWeight:400,fontSize:12,color:"#8D8D8D"}}>usually a reading mistake, not theft</span></summary>{less.slice(0,100).map(item)}</details>}
        {meter.length>0&&<details style={box}><summary style={sumS}>Hour-meter numbers to fix ({meter.length}) <span style={{fontWeight:400,fontSize:12,color:"#8D8D8D"}}>can't be judged until corrected</span></summary>{meter.slice(0,100).map(item)}</details>}
        {(generators||[]).filter(g=>isKhGen(g)&&(!dscStore||g.loc===dscStore)).map(g=>(<KhMonthlyCard key={g.id} gen={g} readings={dieselReadings}/>))}
        <div style={{fontSize:11.5,color:"#8D8D8D",lineHeight:1.5,padding:"0 4px"}}>How a day gets flagged: each generator has a normal rate (litres per hour), learned from its own past readings. Hours run × that rate = what it should use. If what actually left the tank is more than 20% off from that, and by at least 25 L, the day is flagged. Click any line for the full breakdown.</div>
      </div>);
    })()}
    {tab==="readings"&&(()=>{
      // Generator options: those at the selected branch (or all gens that have readings)
      const gensWithReadings=new Set(dieselReadings.map(r=>r.generatorId));
      const genOpts=(generators||[]).filter(g=>(!rdStore||g.loc===rdStore)&&(rdStore||gensWithReadings.has(g.id)));
      // Opening diesel level = the TANK's level before this reading (withTankUsed;
      // a store's generators share one tank), else worked back from the first reading
      const openMap={};
      dieselReadings.forEach(r=>{openMap[r.id]=r.openEst!=null?r.openEst:(r.dieselLevelActual!=null&&r.consumptionLitres!=null?r.dieselLevelActual-(r.dieselAdded||0)+r.consumptionLitres:null);});
      // Transfers OUT per (tank, date) — moved to vehicles/oven, not burned — shown
      // on the tank's first reading that day. txMap = litres; txLabelMap = destinations.
      const tkK=tankKeyFn(generators);const firstOfDay={};[...dieselReadings].sort((a,b)=>String(a.createdAt||"").localeCompare(String(b.createdAt||""))).forEach(r=>{const kk=(r.tank||r.generatorId)+"|"+r.date;if(!firstOfDay[kk])firstOfDay[kk]=r.id;});
      const txMap={};const txLabelMap={};(dieselTransfers||[]).forEach(t=>{const kk=tkK(t.sourceGenId,t.storeLoc)+"|"+t.date;txMap[kk]=(txMap[kk]||0)+(t.litres||0);(txLabelMap[kk]=txLabelMap[kk]||[]).push(`${(t.litres||0).toLocaleString()} L → ${t.destLabel||t.destType||"out"}`);});
      const isOvenId=(id)=>((generators||[]).find(g=>g.id===id)?.assetType)==="oven";
      // USED = the diesel the GENERATOR actually burned = tank drop minus what
      // was transferred out (prior close + added - transfers - close).
      // EXPECTED = the model the flag uses: hours × the store's learned rate.
      // (Do NOT use consumption_litres here — for imported rows that column
      // holds the sheet's ACTUAL consumption, so it equals Used and the row
      // looked flagged against a hidden third number.) Ovens have no hours
      // model, so no expected.
      const usedOf=(r)=>r.usedL!=null?Math.round(r.usedL):null; // same tank figure as every report (withTankUsed)
      const rateOf=(r)=>{const b=genBaselines?.find(x=>x.generator_id===r.generatorId);return b?.avg_litres_per_hour??null;};
      const expectedOf=(r)=>{if(isOvenId(r.generatorId)||r.meterKh)return null;const rt=rateOf(r);return(rt!=null&&r.hoursRun)?Math.round(r.hoursRun*rt):null;};
      const rows=dieselReadings
        .filter(r=>!rdStore||r.storeLoc===rdStore)
        .filter(r=>!rdGen||r.generatorId===rdGen)
        .filter(r=>!rdFrom||r.date>=rdFrom)
        .filter(r=>!rdTo||r.date<=rdTo)
        .sort((a,b)=>b.date.localeCompare(a.date)||a.storeLoc.localeCompare(b.storeLoc));
      const genName=(id)=>(generators||[]).find(g=>g.id===id)?.name||id;
      const tHours=rows.reduce((s,r)=>s+(hoursOk(r)?(r.hoursRun||0):0),0);
      const badHrs=rows.filter(r=>!hoursOk(r)).length;
      const tUsed=rows.reduce((s,r)=>s+(usedOf(r)||0),0);
      const tAdded=rows.reduce((s,r)=>s+(r.dieselAdded||0),0);
      const tBatches=rows.reduce((s,r)=>s+(r.batchesProduced||0),0);
      const tPans=rows.reduce((s,r)=>s+(r.pansFired||0),0);
      const tTransferred=rows.reduce((s,r)=>s+(txMap[r.generatorId+"|"+r.date]||0),0);
      const kpiCount=4+(tBatches>0?1:0)+(tTransferred>0?1:0);
      // Pagination
      const pageCount=Math.max(1,Math.ceil(rows.length/rdPageSize));
      const curPage=Math.min(rdPage,pageCount-1);
      const pageRows=rows.slice(curPage*rdPageSize,(curPage+1)*rdPageSize);
      const txKey=(r)=>(r.tank||r.generatorId)+"|"+r.date;
      const txOf=(r)=>firstOfDay[txKey(r)]===r.id?(txMap[txKey(r)]||0):0;
      const txNote=(r)=>firstOfDay[txKey(r)]===r.id?(txLabelMap[txKey(r)]||[]).join("; "):"";
      // Grid power beside generator hours: hours from the power on/off log
      // (else the reading's own NEPA hours), units from the store's NEPA
      // meter reading for that day (Power (NEPA) tab).
      const pwDay=powerHoursByDay(powerPeriods);const nplEnd={};(nepaPeriodLogs||[]).forEach(n=>{nplEnd[n.storeLoc+"|"+n.toDate]=n;});
      const gridOf=(r)=>{const p=pwDay[r.storeLoc+"|"+r.date];const n=nplEnd[r.storeLoc+"|"+r.date];
        return{hrs:p?Math.round(p.ms/36e4)/10:(r.nepaHours||null),units:n?nplUnits(n):((r.nepaMeterOpening!=null&&r.nepaMeterClosing!=null)?Math.round((r.nepaMeterClosing-r.nepaMeterOpening)*10)/10:null),since:n&&n.fromDate!==n.toDate?n.fromDate:null};};
      const cols=["Date","Branch","Asset","Open Hrs","Close Hrs","Hours Run","Open Level (L)","Close Level (L)","Added (L)","Used (L)","Transferred Out (L)","Expected (L)","Batches","Pans","Rate (L/hr | L per batch/pan)","Power (h)","Grid Units","Notes"];
      const sth={...th,whiteSpace:"nowrap",position:"sticky",top:0,zIndex:1,background:"#F4F4F4"};
      const resetPage=()=>setRdPage(0);
      const exportCsv=()=>{
        const head=cols.join(",");
        const body=rows.map(r=>[r.date,r.storeLoc,genName(r.generatorId),r.genHoursOpening??"",r.genHoursClosing??"",r.hoursRun??"",openMap[r.id]??"",r.dieselLevelActual??"",r.dieselAdded??"",usedOf(r)??"",txOf(r)||"",expectedOf(r)??"",r.batchesProduced??"",r.pansFired??"",r.rateL!=null?r.rateL.toFixed(2):"",gridOf(r).hrs??"",gridOf(r).units??"",[(r.notes||""),txNote(r)].filter(Boolean).join(" | ").replace(/[",\n]/g," ")].join(",")).join("\n");
        const blob=new Blob([head+"\n"+body],{type:"text/csv"});
        const url=URL.createObjectURL(blob);const a=document.createElement("a");
        a.href=url;a.download=`diesel-readings${rdStore?"-"+rdStore.replace(/\s+/g,"_"):""}.csv`;a.click();URL.revokeObjectURL(url);
      };
      return(<div>
        <div style={{background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",padding:16,marginBottom:14,display:"flex",gap:12,flexWrap:"wrap",alignItems:"flex-end"}}>
          {!scopeStore&&<div><div style={{fontSize:11,color:"#8D8D8D",marginBottom:4,fontWeight:600}}>Branch</div><select style={{...inp,width:isMob()?"100%":180}} value={rdStore} onChange={e=>{setRdStore(e.target.value);setRdGen("");resetPage();}}><option value="">All branches</option>{(locations||[]).map(l=>(<option key={l} value={l}>{l}</option>))}</select></div>}
          <div><div style={{fontSize:11,color:"#8D8D8D",marginBottom:4,fontWeight:600}}>Generator</div><select style={{...inp,width:isMob()?"100%":200}} value={rdGen} onChange={e=>{setRdGen(e.target.value);resetPage();}}><option value="">All generators</option>{genOpts.map(g=>(<option key={g.id} value={g.id}>{g.name}</option>))}</select></div>
          <div><div style={{fontSize:11,color:"#8D8D8D",marginBottom:4,fontWeight:600}}>From</div><input type="date" style={{...inp,width:150}} value={rdFrom} onChange={e=>{setRdFrom(e.target.value);resetPage();}}/></div>
          <div><div style={{fontSize:11,color:"#8D8D8D",marginBottom:4,fontWeight:600}}>To</div><input type="date" style={{...inp,width:150}} value={rdTo} onChange={e=>{setRdTo(e.target.value);resetPage();}}/></div>
          {(rdStore||rdGen||rdFrom||rdTo)&&<button onClick={()=>{setRdStore("");setRdGen("");setRdFrom("");setRdTo("");resetPage();}} style={{padding:"9px 14px",borderRadius:8,border:"1.5px solid #E0E0E0",background:"#fff",color:"#525252",fontSize:12,fontWeight:600,cursor:"pointer"}}>Clear</button>}
          <div style={{flex:1}}/>
          <button onClick={exportCsv} disabled={rows.length===0} style={{display:"flex",alignItems:"center",gap:5,padding:"9px 14px",borderRadius:8,border:"1.5px solid "+P,background:rows.length?"#D0E2FF":"#F4F4F4",color:rows.length?P:"#8D8D8D",fontSize:12,fontWeight:600,cursor:rows.length?"pointer":"not-allowed"}}><Download size={14}/>Export CSV</button>
        </div>
        <div style={{display:"grid",gridTemplateColumns:isMob()?"1fr 1fr 1fr":`repeat(${kpiCount},1fr)`,gap:12,marginBottom:14}}>
          <Kpi icon={FileText} label="Readings" value={rows.length}/>
          <Kpi icon={Clock} label="Total Hours Run" value={Math.round(tHours).toLocaleString()} sub={badHrs?`${badHrs} bad meter reading${badHrs>1?"s":""} left out`:undefined}/>
          <Kpi icon={Droplet} label="Total Used" value={tUsed.toLocaleString()+" L"} sub="Measured tank drop"/>
          <Kpi icon={Fuel} label="Total Added" value={tAdded.toLocaleString()+" L"}/>
          {tTransferred>0&&<Kpi icon={Send} label="Transferred Out" value={tTransferred.toLocaleString()+" L"} sub="To vehicles / oven"/>}
          {tBatches>0&&<Kpi icon={Package} label={tPans?"Batches + Pans Fired":"Bread Batches"} value={tBatches.toLocaleString()+(tPans?" + "+tPans.toLocaleString():"")} sub={tUsed>0?`${(tUsed/(tBatches+tPans)).toFixed(2)} L per batch${tPans?"/pan":""} avg`:""}/>}
        </div>
        <div style={{background:"#fff",borderRadius:14,border:"1px solid #E8ECF1",overflow:"hidden"}}>
          {rows.length===0?<div style={{padding:30,textAlign:"center",color:"#8D8D8D",fontSize:13}}>No readings for this filter. Pick a branch/generator/date range above.</div>
          :<><div style={{overflow:"auto",maxHeight:"60vh"}}><table style={{width:"100%",borderCollapse:"collapse",minWidth:1000}}><thead><tr>{cols.map(h=>(<th key={h} style={sth}>{h}</th>))}</tr></thead>
          <tbody>{pageRows.map(r=>(<tr key={r.id} style={{borderBottom:"1px solid #F4F4F4",background:r.discrepancyFlag?"#FFF6F6":""}}>
            <td style={{...tc,whiteSpace:"nowrap"}}><span style={{display:"inline-flex",alignItems:"center",gap:5}}>{r.discrepancyFlag&&<button onClick={()=>setDscRow({...r,openLevel:openMap[r.id]})} title="Why is this flagged? Click to explain" style={{display:"inline-flex",alignItems:"center",padding:2,border:"none",background:"none",cursor:"pointer"}}><AlertTriangle size={13} color="#DA1E28"/></button>}{r.date}{(()=>{const ph=readingPhotos(r);return ph.length?<button onClick={()=>setPhotoRow(r)} title={"View photo"+(ph.length>1?"s":"")+": "+ph.map(p=>p.label.toLowerCase()).join(" + ")} style={{display:"inline-flex",alignItems:"center",gap:2,padding:2,border:"none",background:"none",cursor:"pointer",color:P,fontSize:10,fontWeight:700}}><Camera size={12} color={P}/>{ph.length>1?ph.length:null}</button>:null;})()}</span></td>
            <td style={tc}>{r.storeLoc}</td>
            <td style={{...tc,fontWeight:600}}>{genName(r.generatorId)}</td>
            <td style={tc}>{r.genHoursOpening!=null?r.genHoursOpening.toLocaleString()+(r.meterKh?" Kh":""):"-"}<MeterChangedTag r={r}/></td>
            <td style={tc}>{r.genHoursClosing!=null?r.genHoursClosing.toLocaleString()+(r.meterKh?" Kh":""):"-"}</td>
            <td style={{...tc,fontWeight:600}}>{!hoursOk(r)?<span title="Impossible hour-meter value, left out of totals. The meter reading was probably typed wrong." style={{color:"#DA1E28"}}>{r.hoursRun.toLocaleString(undefined,{maximumFractionDigits:1})} ?</span>:r.hoursRun?(r.meterKh?<span title="This meter moves in 10-hour steps; it is checked month by month">~{Math.round(r.hoursRun)}</span>:r.hoursRun.toFixed(1)):"-"}</td>
            <td style={tc}>{openMap[r.id]!=null?openMap[r.id].toLocaleString():"-"}</td>
            <td style={{...tc,fontWeight:600}}>{r.dieselLevelActual!=null?r.dieselLevelActual.toLocaleString():"-"}</td>
            <td style={tc}>{r.dieselAdded?r.dieselAdded.toLocaleString():"-"}</td>
            <td style={{...tc,fontWeight:600}}>{usedOf(r)!=null?usedOf(r).toLocaleString():"-"}{r.tankDay&&(()=>{const d=r.tankDay,others=d.gens.filter(id=>id!==r.generatorId).map(genName).join(" and ");const n=v=>v!=null?Math.round(v).toLocaleString()+" L":"?";
              const sum=d.used!=null?n(d.open)+(d.added?" + "+n(d.added)+" received":"")+(d.tf?(d.tf<0?" - "+n(-d.tf)+" moved out":" + "+n(d.tf)+" moved in"):"")+" - "+n(d.close)+" left = "+n(d.used)+" used":"";
              return <div title={others+" was also logged on "+r.date+" - both draw from the one tank."+(sum?" The tank that day: "+sum+", shared by the hours each generator ran: this one ran "+(r.hoursRun?r.hoursRun.toFixed(1):"0")+" h, so "+n(usedOf(r))+".":"")} style={{fontSize:10,fontWeight:400,color:"#8D8D8D",whiteSpace:"nowrap",cursor:"help"}}>shared tank{d.used!=null?" ("+n(d.used)+" that day)":""}</div>;})()}</td>
            <td style={{...tc,color:txOf(r)>0?"#8A3FFC":"#8D8D8D",fontWeight:txOf(r)>0?600:400}} title={txNote(r)}>{txOf(r)>0?txOf(r).toLocaleString()+" L":"-"}</td>
            <td style={{...tc,color:"#8D8D8D"}}>{expectedOf(r)!=null?expectedOf(r).toLocaleString():"-"}</td>
            <td style={{...tc,fontWeight:r.batchesProduced!=null?600:400,color:r.batchesProduced!=null?"#8B5CF6":"#161616"}}>{r.batchesProduced!=null?r.batchesProduced.toLocaleString():"-"}</td>
            <td style={{...tc,color:r.pansFired!=null?"#8B5CF6":"#161616"}}>{r.pansFired!=null?r.pansFired.toLocaleString():"-"}</td>
            <td style={tc}>{r.rateL!=null?r.rateL.toFixed(2):"-"}</td>
            {(()=>{const gr=gridOf(r);return(<><td style={{...tc,color:gr.hrs!=null?"#8B5CF6":"#A8A8A8"}}>{gr.hrs!=null?gr.hrs.toFixed(1):"-"}</td><td style={{...tc,color:gr.units!=null?"#8B5CF6":"#A8A8A8"}} title={gr.since?"Meter reading covers the days since "+gr.since:""}>{gr.units!=null?gr.units.toLocaleString()+(gr.since?"*":""):"-"}</td></>);})()}
            <td style={{...tc,whiteSpace:"nowrap"}}>{(r.notes||txOf(r)>0)?<button onClick={()=>setNoteRow({date:r.date,gen:genName(r.generatorId),store:r.storeLoc,notes:r.notes||"",transfers:txLabelMap[r.generatorId+"|"+r.date]||[]})} title="View notes" style={{display:"inline-flex",alignItems:"center",gap:4,padding:"3px 9px",borderRadius:6,border:"1px solid "+(txOf(r)>0?"#E0D4FF":"#E0E0E0"),background:txOf(r)>0?"#F5F0FF":"#fff",fontSize:11,fontWeight:600,color:txOf(r)>0?"#8A3FFC":"#525252",cursor:"pointer"}}><FileText size={11}/>{txOf(r)>0?"Transfer":"Note"}</button>:<span style={{color:"#C6C6C6"}}>-</span>}</td>
          </tr>))}</tbody></table></div>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,padding:"10px 16px",borderTop:"1px solid #E8ECF1",flexWrap:"wrap"}}>
            <div style={{display:"flex",alignItems:"center",gap:8,fontSize:12,color:"#525252"}}>
              <span>Rows per page</span>
              <select value={rdPageSize} onChange={e=>{setRdPageSize(parseInt(e.target.value));resetPage();}} style={{padding:"5px 8px",borderRadius:6,border:"1px solid #E0E0E0",fontSize:12,fontFamily:"inherit"}}>{[25,50,100].map(n=>(<option key={n} value={n}>{n}</option>))}</select>
              <span style={{color:"#8D8D8D"}}>{rows.length===0?0:curPage*rdPageSize+1}-{Math.min((curPage+1)*rdPageSize,rows.length)} of {rows.length}</span>
            </div>
            <div style={{display:"flex",alignItems:"center",gap:6}}>
              <button onClick={()=>setRdPage(Math.max(0,curPage-1))} disabled={curPage<=0} style={{padding:"6px 12px",borderRadius:7,border:"1.5px solid #E0E0E0",background:curPage<=0?"#F4F4F4":"#fff",color:curPage<=0?"#C6C6C6":"#525252",fontSize:12,fontWeight:600,cursor:curPage<=0?"not-allowed":"pointer"}}>Prev</button>
              <span style={{fontSize:12,color:"#525252"}}>Page {curPage+1} of {pageCount}</span>
              <button onClick={()=>setRdPage(Math.min(pageCount-1,curPage+1))} disabled={curPage>=pageCount-1} style={{padding:"6px 12px",borderRadius:7,border:"1.5px solid #E0E0E0",background:curPage>=pageCount-1?"#F4F4F4":"#fff",color:curPage>=pageCount-1?"#C6C6C6":"#525252",fontSize:12,fontWeight:600,cursor:curPage>=pageCount-1?"not-allowed":"pointer"}}>Next</button>
            </div>
          </div></>}
        </div>
      </div>);
    })()}
        {lossForm&&(<Modal title="Accept a diesel loss" onClose={()=>{setLossForm(null);setMsg("");}}>
      <div style={{padding:"10px 14px",borderRadius:8,background:"#FFF1F1",color:"#A2191F",fontSize:12,marginBottom:14}}>Only accept a loss when the diesel is really gone. If the count was wrong, correct the reading in Daily stock instead - the warning then goes away by itself. An accepted loss takes the litres off the books for good; it shows on the purchase in amber with your reason, and is recorded in the change history.</div>
      <div style={{fontSize:13,fontWeight:600,marginBottom:12}}>{lossForm.purchase.supplier} ({lossForm.purchase.date}) - {purchaseRemaining(lossForm.purchase).toLocaleString()} L left on the books, {(pstock.byId[lossForm.purchase.id]?.missing||0).toLocaleString()} L missing</div>
      <Field label="Where was it lost?"><div style={{display:"flex",gap:8}}>{[["main","Main tank"],["tanker","Diesel tanker"]].map(([v,t])=>(<button key={v} onClick={()=>setLossForm({...lossForm,location:v})} style={{padding:"8px 14px",borderRadius:8,fontSize:12,fontWeight:600,cursor:"pointer",border:"1.5px solid "+(lossForm.location===v?P:"#E0E0E0"),background:lossForm.location===v?"#D0E2FF":"#fff",color:lossForm.location===v?P:"#525252"}}>{t}</button>))}</div></Field>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
        <Field label="Litres lost *"><input style={{...inp,fontWeight:700}} type="number" value={lossForm.litres} onChange={e=>setLossForm({...lossForm,litres:e.target.value})}/></Field>
        <Field label="Date *"><input style={inp} type="date" value={lossForm.date} onChange={e=>setLossForm({...lossForm,date:e.target.value})}/></Field>
      </div>
      <Field label="Reason *"><input style={inp} value={lossForm.reason} onChange={e=>setLossForm({...lossForm,reason:e.target.value})} placeholder="e.g. leak found at the tank valve; theft reported to police"/></Field>
      {msg&&msg.startsWith("Error")&&<div style={{padding:10,borderRadius:8,background:"#FFF1F1",color:"#A2191F",fontSize:12,marginBottom:10}}>{msg.replace(/^Error: /,"")}</div>}
      <div style={{display:"flex",gap:10,justifyContent:"flex-end"}}><button onClick={()=>{setLossForm(null);setMsg("");}} style={{padding:"9px 20px",borderRadius:8,border:"1.5px solid #E0E0E0",background:"#fff",color:"#525252",fontSize:13,fontWeight:600,cursor:"pointer"}}>Cancel</button>
        <button onClick={saveLoss} disabled={saving} style={{padding:"9px 20px",borderRadius:8,border:"none",background:saving?"#C6C6C6":"#DA1E28",color:"#fff",fontSize:13,fontWeight:700,cursor:"pointer"}}>{saving?"Saving...":"Accept loss"}</button></div>
    </Modal>)}
        {editPurchase&&(<Modal title="Edit Purchase" onClose={()=>{setEditPurchase(null);setMsg("");}}>
      {editPurchase.locked&&<div style={{padding:"8px 12px",borderRadius:8,background:"#F4F4F4",color:"#525252",fontSize:12,marginBottom:10,display:"flex",gap:6,alignItems:"center"}}><Lock size={13}/>{editPurchase.dest==="tanker"?"The diesel tanker has been checked since this purchase":"The main tank has been counted since this purchase"}, so its date and litres are locked - only the Super Admin can change them. You can still correct the supplier and price.</div>}
      <Field label="Date *"><input style={inp} type="date" disabled={!!editPurchase.locked} value={editPurchase.date} onChange={e=>setEditPurchase({...editPurchase,date:e.target.value})}/></Field>
      <Field label="Supplier *"><input style={inp} value={editPurchase.supplier} onChange={e=>setEditPurchase({...editPurchase,supplier:e.target.value})}/></Field>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
        <Field label="Paid Litres * (invoice)"><input style={inp} type="number" disabled={!!editPurchase.locked} value={editPurchase.litres} onChange={e=>setEditPurchase({...editPurchase,litres:e.target.value})}/></Field>
        <Field label="Received Litres (actual)"><input style={inp} type="number" disabled={!!editPurchase.locked} placeholder={editPurchase.litres||"= paid"} value={editPurchase.litresReceived} onChange={e=>setEditPurchase({...editPurchase,litresReceived:e.target.value})}/></Field>
      </div>
      {editPurchase.litresReceived&&parseFloat(editPurchase.litresReceived)!==parseFloat(editPurchase.litres)&&<div style={{padding:"6px 12px",borderRadius:6,background:"#E8F5E9",marginBottom:10,fontSize:12,color:"#24A148",fontWeight:600}}>Excess: {(parseFloat(editPurchase.litresReceived||0)-parseFloat(editPurchase.litres||0)).toLocaleString()} L free diesel</div>}
      <Field label="Price per Litre"><input style={inp} type="number" placeholder="0 = unknown" value={editPurchase.pricePerL} onChange={e=>setEditPurchase({...editPurchase,pricePerL:e.target.value})}/></Field>
      {editPurchase.litres&&editPurchase.pricePerL&&<div style={{padding:"10px 14px",borderRadius:8,background:"#D0E2FF",marginBottom:12}}><div style={{fontSize:11,color:P,fontWeight:600}}>Total Cost</div><div style={{fontSize:20,fontWeight:700,color:P}}>{fmt(parseFloat(editPurchase.litres||0)*parseFloat(editPurchase.pricePerL||0))}</div></div>}
      {msg&&<div style={{padding:10,borderRadius:8,background:msg.startsWith("Error")?"#DA1E2818":"#24A14818",color:msg.startsWith("Error")?"#DA1E28":"#24A148",fontSize:12,marginBottom:10}}>{msg}</div>}
      <div style={{display:"flex",gap:10,justifyContent:"flex-end"}}>
        <button onClick={()=>{setEditPurchase(null);setMsg("");}} style={{padding:"9px 20px",borderRadius:8,border:"1.5px solid #E0E0E0",background:"#fff",color:"#525252",fontSize:13,fontWeight:600,cursor:"pointer"}}>Cancel</button>
        <button onClick={handleEditPurchase} disabled={saving||!editPurchase.supplier||!editPurchase.litres} style={{display:"flex",alignItems:"center",gap:6,padding:"9px 20px",borderRadius:8,border:"none",background:(editPurchase.supplier&&editPurchase.litres&&!saving)?P:"#C6C6C6",color:"#fff",fontSize:13,fontWeight:600,cursor:(editPurchase.supplier&&editPurchase.litres&&!saving)?"pointer":"not-allowed"}}><Save size={14}/>{saving?"Saving...":"Update"}</button>
      </div>
    </Modal>)}
        {showAddPurchase&&(<Modal title="Log Diesel Purchase" onClose={()=>{setShowAddPurchase(false);setMsg("");}}>
      <Field label="Date *"><input style={inp} type="date" value={pf.date} onChange={e=>setPf({...pf,date:e.target.value})}/></Field>
      <Field label="Supplier *"><select style={inp} value={pf.supplier} onChange={e=>setPf({...pf,supplier:e.target.value})}><option value="">-- Select Supplier --</option>{(vendors||[]).filter(v=>v.type==="Diesel Supplier"||v.type==="Fuel"||v.type==="Fuel Station").map(v=>(<option key={v.id} value={v.name}>{v.name}</option>))}</select></Field>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}><Field label="Paid Litres * (invoice)"><input style={inp} type="number" placeholder="e.g. 5000" value={pf.litres} onChange={e=>setPf({...pf,litres:e.target.value})}/></Field><Field label="Received Litres (actual)"><input style={inp} type="number" placeholder={pf.litres||"= paid"} value={pf.litresReceived} onChange={e=>setPf({...pf,litresReceived:e.target.value})}/></Field></div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}><Field label="Price per Litre"><input style={inp} type="number" placeholder="e.g. 1200" value={pf.pricePerL} onChange={e=>setPf({...pf,pricePerL:e.target.value})}/></Field><div/></div>
      {routesReady&&<Field label="Where did it go?"><div style={{display:"flex",gap:8,flexWrap:"wrap"}}>{[["main","Into the main tank"],["tanker","Into the diesel tanker"],["direct","Straight to stores"]].map(([v,t])=>(<button key={v} onClick={()=>setPf({...pf,destination:v})} style={{padding:"8px 14px",borderRadius:8,fontSize:12,fontWeight:600,cursor:"pointer",border:"1.5px solid "+(pf.destination===v?P:"#E0E0E0"),background:pf.destination===v?"#D0E2FF":"#fff",color:pf.destination===v?P:"#525252"}}>{t}</button>))}</div></Field>}
      {routesReady&&pf.destination==="tanker"&&<div style={{fontSize:11,color:"#8D8D8D",marginTop:-6,marginBottom:12}}>Pumped straight into the diesel tanker - it never goes through the main tank. Deliver it to the stores with Distribute -&gt; From the diesel tanker.</div>}
      {routesReady&&pf.destination==="direct"&&(()=>{const recv=parseFloat(pf.litresReceived||pf.litres)||0;const sum=pf.drops.reduce((a,d)=>a+(parseFloat(d.litres)||0),0);const setDrop=(i,k,v)=>setPf({...pf,drops:pf.drops.map((d,j)=>j===i?{...d,[k]:v}:d)});return(<div style={{padding:12,borderRadius:10,background:"#F8FAFF",border:"1px solid #D0E2FF",marginBottom:12}}>
        <div style={{fontSize:12,fontWeight:700,marginBottom:8}}>Delivered to which stores?</div>
        {pf.drops.map((d,i)=>(<div key={i} style={{display:"flex",gap:8,marginBottom:8,alignItems:"center"}}><select style={{...inp,flex:2}} value={d.storeLoc} onChange={e=>setDrop(i,"storeLoc",e.target.value)}><option value="">-- Store --</option>{locations.map(l=>(<option key={l} value={l}>{l}</option>))}</select><input style={{...inp,flex:1}} type="number" placeholder="Litres" value={d.litres} onChange={e=>setDrop(i,"litres",e.target.value)}/>{pf.drops.length>1&&<button onClick={()=>setPf({...pf,drops:pf.drops.filter((_,j)=>j!==i)})} title="Remove" style={{border:"none",background:"none",cursor:"pointer",color:"#DA1E28"}}><X size={14}/></button>}</div>))}
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}><button onClick={()=>setPf({...pf,drops:[...pf.drops,{storeLoc:"",litres:""}]})} style={{padding:"5px 10px",borderRadius:6,border:"1.5px solid #E0E0E0",background:"#fff",fontSize:12,cursor:"pointer"}}>+ Another store</button><span style={{fontSize:12,fontWeight:600,color:sum>recv?"#DA1E28":sum===recv&&recv>0?"#24A148":"#525252"}}>{sum.toLocaleString()} of {recv.toLocaleString()} L</span></div>
        <div style={{fontSize:11,color:"#8D8D8D",marginTop:6}}>This diesel goes straight to the stores - it never enters the main tank or the diesel tanker. Each store still accepts its delivery in the Diesel Log.</div>
      </div>);})()}
      {pf.litresReceived&&parseFloat(pf.litresReceived)!==parseFloat(pf.litres||0)&&<div style={{padding:"6px 12px",borderRadius:6,background:"#E8F5E9",marginBottom:10,fontSize:12,color:"#24A148",fontWeight:600}}>Excess: {(parseFloat(pf.litresReceived||0)-parseFloat(pf.litres||0)).toLocaleString()} L free diesel</div>}
      {pf.litres&&pf.pricePerL&&<div style={{padding:"10px 14px",borderRadius:8,background:"#D0E2FF",marginBottom:12}}><div style={{fontSize:11,color:P,fontWeight:600}}>Total Cost (paid litres × price)</div><div style={{fontSize:20,fontWeight:700,color:P}}>{fmt(parseFloat(pf.litres||0)*parseFloat(pf.pricePerL||0))}</div></div>}
      <Field label="Notes"><input style={inp} placeholder="Optional notes" value={pf.notes} onChange={e=>setPf({...pf,notes:e.target.value})}/></Field>
      <div style={{display:"flex",gap:10,justifyContent:"flex-end",marginTop:8}}><button onClick={()=>{setShowAddPurchase(false);setMsg("");}} style={{padding:"9px 20px",borderRadius:8,border:"1.5px solid #E0E0E0",background:"#fff",color:"#525252",fontSize:13,fontWeight:600,cursor:"pointer"}}>Cancel</button><button onClick={handleAddPurchase} disabled={saving||!pf.supplier||!pf.litres||!pf.pricePerL} style={{display:"flex",alignItems:"center",gap:6,padding:"9px 20px",borderRadius:8,border:"none",background:(pf.supplier&&pf.litres&&pf.pricePerL&&!saving)?P:"#C6C6C6",color:"#fff",fontSize:13,fontWeight:600,cursor:(pf.supplier&&pf.litres&&pf.pricePerL&&!saving)?"pointer":"not-allowed"}}><Save size={14}/>{saving?"Saving...":"Save Purchase"}</button></div>
    </Modal>)}
    {showDistribute&&(<Modal title="Distribute Diesel to Store" onClose={()=>{setShowDistribute(false);setDistPurchaseId(null);setDistAuto(false);setMsg("");}}>
      {routesReady&&<Field label="From where?"><div style={{display:"flex",gap:8,flexWrap:"wrap"}}>{[["tanker","From the diesel tanker"],["direct","Straight from a supplier"]].map(([v,t])=>(<button key={v} onClick={()=>{setDistSource(v);if(v==="direct"){const d=dieselPurchases.find(p=>!isAdj(p)&&isDirect(p)&&purchaseRemaining(p)>0);setDistPurchaseId(d?d.id:null);}else setDistPurchaseId(oldestWithDiesel());setDistAuto(true);}} style={{padding:"8px 14px",borderRadius:8,fontSize:12,fontWeight:600,cursor:"pointer",border:"1.5px solid "+(distSource===v?P:"#E0E0E0"),background:distSource===v?"#D0E2FF":"#fff",color:distSource===v?P:"#525252"}}>{t}</button>))}</div></Field>}
      {routesReady&&distSource==="tanker"&&depot.start&&<div style={{fontSize:12,color:depot.tankerNow>0?"#525252":"#B45309",marginTop:-6,marginBottom:12}}>The diesel tanker has <b>{Math.max(0,depot.tankerNow).toLocaleString()} L</b> on record.{depot.tankerNow<=0?" Record the loading or purchase first (Daily stock -> Load diesel tanker, or Log Purchase -> Into the diesel tanker).":""}</div>}
      {routesReady&&distSource==="direct"&&!dieselPurchases.some(p=>!isAdj(p)&&isDirect(p)&&purchaseRemaining(p)>0)&&<div style={{fontSize:12,color:"#B45309",marginTop:-6,marginBottom:12}}>No purchase marked "Straight to stores" has diesel left. Log the purchase first (Log Purchase -> Straight to stores).</div>}
      {!(routesReady&&distSource==="direct")?(()=>{const want=parseFloat(df.litres)||0;const pv=distPreview(want,df.date);const nm=id=>{const q=dieselPurchases.find(x=>x.id===id);return q?q.supplier+" ("+q.date+")":"?";};const queue=tankerQueue();
        return(<div style={{padding:"10px 14px",borderRadius:8,background:"#F4F4F4",marginBottom:14}}>
          <div style={{fontSize:11,color:"#8D8D8D",marginBottom:4}}>Paid for from {want>0?"":"(oldest purchase first)"}</div>
          {want>0?<>{pv.parts.map(x=>(<div key={x.purchaseId} style={{display:"flex",justifyContent:"space-between",gap:10,fontSize:13}}><span style={{fontWeight:600}}>{nm(x.purchaseId)}</span><span>{Math.round(x.litres).toLocaleString()} L</span></div>))}
            {pv.late&&<div style={{fontSize:12,color:"#B45309",marginTop:4}}>{pv.late.supplier} was bought on {pv.late.date}, after this delivery's date. Check the dates.</div>}
            {pv.uncovered>0&&<div style={{fontSize:12,color:"#B45309",marginTop:4}}><b>{Math.round(pv.uncovered).toLocaleString()} L</b> is not covered by any purchase that had reached the diesel tanker by {df.date}. Record the loading or the purchase first (or correct its date).</div>}</>
          :<div style={{fontSize:13}}>{queue.length?queue.slice(0,3).map(q=>q.supplier+" ("+q.date+") "+Math.round(deliverableOf(q)).toLocaleString()+" L left").join(", then "):"No purchase has diesel left on the books. Log the purchase first."}</div>}
          <div style={{fontSize:11,color:"#8D8D8D",marginTop:6}}>The diesel in the tanker is mixed, so a delivery is paid for from the oldest purchase first; when that one runs out, the rest comes from the next one. Diesel still in the main tank is not touched until it is loaded.</div>
        </div>);})()
      :<>{distPurchaseId&&!distAuto&&(()=>{const p=dieselPurchases.find(x=>x.id===distPurchaseId);return p?<div style={{padding:"10px 14px",borderRadius:8,background:"#F4F4F4",marginBottom:14}}><div style={{fontSize:11,color:"#8D8D8D"}}>From Purchase</div><div style={{fontSize:13,fontWeight:600}}>{p.supplier} - {p.date} - {purchaseRemaining(p).toLocaleString()} L remaining</div></div>:null;})()}
      {(!distPurchaseId||distAuto)&&<Field label="Which purchase did the supplier deliver?"><select style={inp} value={distPurchaseId||""} onChange={e=>{setDistPurchaseId(e.target.value||null);setDistAuto(true);}}><option value="">-- Choose the purchase --</option>{dieselPurchases.filter(p=>!isAdj(p)&&isDirect(p)&&purchaseRemaining(p)>0).map(p=>(<option key={p.id} value={p.id}>{p.supplier} ({p.date}) - {purchaseRemaining(p).toLocaleString()} L left</option>))}</select></Field>}
      {distPurchaseId&&(()=>{const p=dieselPurchases.find(x=>x.id===distPurchaseId);const want=parseFloat(df.litres)||0;return p&&want>purchaseRemaining(p)?<div style={{fontSize:11,marginTop:-8,marginBottom:12,color:"#B45309"}}>Only {purchaseRemaining(p).toLocaleString()} L left on this purchase.</div>:null;})()}</>}
      <Field label="Date *"><input style={inp} type="date" value={df.date} onChange={e=>setDf({...df,date:e.target.value})}/></Field>
      <Field label="Store Location *"><select style={inp} value={df.storeLoc} onChange={e=>setDf({...df,storeLoc:e.target.value})}><option value="">-- Select Store --</option>{locations.map(l=>(<option key={l} value={l}>{l}</option>))}</select></Field>
      <Field label="Litres *"><input style={inp} type="number" placeholder="e.g. 200" value={df.litres} onChange={e=>setDf({...df,litres:e.target.value})}/></Field>
      <Field label="Notes"><input style={inp} placeholder="e.g. Weekly supply" value={df.notes} onChange={e=>setDf({...df,notes:e.target.value})}/></Field>
      <div style={{display:"flex",gap:10,justifyContent:"flex-end",marginTop:8}}><button onClick={()=>{setShowDistribute(false);setDistPurchaseId(null);setMsg("");}} style={{padding:"9px 20px",borderRadius:8,border:"1.5px solid #E0E0E0",background:"#fff",color:"#525252",fontSize:13,fontWeight:600,cursor:"pointer"}}>Cancel</button><button onClick={handleDistribute} disabled={saving||!df.storeLoc||!df.litres} style={{display:"flex",alignItems:"center",gap:6,padding:"9px 20px",borderRadius:8,border:"none",background:(df.storeLoc&&df.litres&&!saving)?P:"#C6C6C6",color:"#fff",fontSize:13,fontWeight:600,cursor:(df.storeLoc&&df.litres&&!saving)?"pointer":"not-allowed"}}><Send size={14}/>{saving?"Sending...":"Distribute"}</button></div>
    </Modal>)}
    {editDist&&(<Modal title="Edit Distribution" onClose={()=>setEditDist(null)}>
      <Field label="Date *"><input style={inp} type="date" value={editDist.date} onChange={e=>setEditDist({...editDist,date:e.target.value})}/></Field>
      <Field label="Store Location *"><select style={inp} value={editDist.storeLoc} onChange={e=>setEditDist({...editDist,storeLoc:e.target.value})}><option value="">-- Select Store --</option>{locations.map(l=>(<option key={l} value={l}>{l}</option>))}</select></Field>
      <Field label="Litres *"><input style={inp} type="number" value={editDist.litres} onChange={e=>setEditDist({...editDist,litres:e.target.value})}/></Field>
      <Field label="Notes"><input style={inp} placeholder="Optional notes" value={editDist.notes||""} onChange={e=>setEditDist({...editDist,notes:e.target.value})}/></Field>
      <div style={{display:"flex",gap:10,justifyContent:"flex-end",marginTop:8}}><button onClick={()=>setEditDist(null)} style={{padding:"9px 20px",borderRadius:8,border:"1.5px solid #E0E0E0",background:"#fff",color:"#525252",fontSize:13,fontWeight:600,cursor:"pointer"}}>Cancel</button><button onClick={handleEditDistribution} disabled={saving||!editDist.storeLoc||!editDist.litres} style={{padding:"9px 20px",borderRadius:8,border:"none",background:(editDist.storeLoc&&editDist.litres&&!saving)?P:"#C6C6C6",color:"#fff",fontSize:13,fontWeight:600,cursor:(editDist.storeLoc&&editDist.litres&&!saving)?"pointer":"not-allowed"}}>{saving?"Saving...":"Save Changes"}</button></div>
    </Modal>)}
  </div>);
}


function LoginPage({onLogin}){
  const [email,setEmail]=useState("");const [pass,setPass]=useState("");const [err,setErr]=useState("");const [showPass,setShowPass]=useState(false);const [loading,setLoading]=useState(false);const [resetMode,setResetMode]=useState(false);const [resetMsg,setResetMsg]=useState("");
  const handle=async()=>{setLoading(true);setErr("");try{await signIn(email,pass);const{data:{session}}=await supabase.auth.getSession();if(session){const profile=await getProfile(session.user.id);onLogin({...profile,uid:session.user.id});}}catch(e){setErr(e.message||"Invalid email or password");}setLoading(false);};
  const handleReset=async()=>{if(!email){setErr("Enter your email first");return;}setLoading(true);setResetMsg("");try{await resetPassword(email);setResetMsg("Password reset email sent! Check your inbox.");setErr("");}catch(e){setErr(e.message);}setLoading(false);};
  return(<div style={{minHeight:"100vh",background:"linear-gradient(135deg,#0F1A2E 0%,#1A3A6B 50%,#0F62FE 100%)",display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"'DM Sans',sans-serif"}}><link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap" rel="stylesheet"/><div style={{background:"#fff",borderRadius:20,padding:"44px 40px",width:400,boxShadow:"0 30px 80px rgba(0,0,0,0.35)"}}><div style={{display:"flex",alignItems:"center",gap:12,marginBottom:30}}><div style={{width:44,height:44,borderRadius:11,background:`linear-gradient(135deg,${P},#4589FF)`,display:"flex",alignItems:"center",justifyContent:"center"}}><Truck size={22} color="#fff"/></div><div><div style={{fontSize:22,fontWeight:700,color:"#0F1A2E"}}>FleetPro</div><div style={{fontSize:11,color:"#8D8D8D",textTransform:"uppercase",letterSpacing:"0.06em"}}>Fleet Management</div></div></div><div style={{marginBottom:20}}><label style={{display:"block",fontSize:12,fontWeight:600,color:"#525252",marginBottom:5}}>Email</label><input type="email" value={email} onChange={e=>{setEmail(e.target.value);setErr("");}} onKeyDown={e=>e.key==="Enter"&&handle()} placeholder="you@micmakin.com" style={{...inp,padding:"12px 14px"}}/></div><div style={{marginBottom:8}}><label style={{display:"block",fontSize:12,fontWeight:600,color:"#525252",marginBottom:5}}>Password</label><div style={{position:"relative"}}><input type={showPass?"text":"password"} value={pass} onChange={e=>{setPass(e.target.value);setErr("");}} onKeyDown={e=>e.key==="Enter"&&handle()} placeholder="Enter password" style={{...inp,padding:"12px 14px",paddingRight:40}}/><button onClick={()=>setShowPass(!showPass)} style={{position:"absolute",right:10,top:"50%",transform:"translateY(-50%)",background:"none",border:"none",cursor:"pointer",padding:4}}>{showPass?<EyeOff size={16} color="#8D8D8D"/>:<Eye size={16} color="#8D8D8D"/>}</button></div></div>{err&&<div style={{color:"#DA1E28",fontSize:12,fontWeight:500,marginBottom:10}}>{err}</div>}<button onClick={resetMode?handleReset:handle} disabled={loading} style={{width:"100%",padding:"13px",borderRadius:10,border:"none",background:P,color:"#fff",fontSize:14,fontWeight:700,cursor:loading?"wait":"pointer",marginTop:14,opacity:loading?0.7:1}}>{loading?(resetMode?"Sending...":"Signing in..."):(resetMode?"Send Reset Link":"Sign In")}</button>{resetMsg&&<div style={{marginTop:12,padding:10,borderRadius:8,background:"#24A14818",color:"#24A148",fontSize:12,textAlign:"center"}}>{resetMsg}</div>}<div style={{textAlign:"center",marginTop:16}}><button onClick={()=>{setResetMode(!resetMode);setErr("");setResetMsg("");}} style={{background:"none",border:"none",color:P,fontSize:12,fontWeight:600,cursor:"pointer"}}>{resetMode?"Back to Sign In":"Forgot Password?"}</button></div></div></div>);
}


function FleetProAppInner(){
  const [user,setUser]=useState(null);const [authLoading,setAuthLoading]=useState(true);
  const [col,setCol]=useState(false);const navigate=useNavigate();const location=useLocation();const page=NAV.find(n=>n.path===location.pathname)?.id||"dashboard";const setPage=(id)=>{const item=NAV.find(n=>n.id===id);if(item)navigate(item.path);};const [showUserMenu,setShowUserMenu]=useState(false);const [mob,setMob]=useState(typeof window!=="undefined"&&window.innerWidth<768);const [showNav,setShowNav]=useState(false);
  useEffect(()=>{const h=()=>{const m=window.innerWidth<768;setMob(m);if(!m)setShowNav(false);};window.addEventListener("resize",h);return()=>window.removeEventListener("resize",h);},[]);
  const [vehicles,setVehicles]=useState([]);const [generators,setGenerators]=useState([]);const [drivers,setDrivers]=useState([]);
  const [workOrders,setWorkOrders]=useState([]);const [fuelLogs,setFuelLogs]=useState([]);const [odoLog,setOdoLog]=useState([]);
  const [papers,setPapers]=useState([]);const [inspections,setInspections]=useState([]);const [svcReminders,setSvcReminders]=useState([]);
  const [locations,setLocations]=useState([]);const [vendors,setVendors]=useState([]);
  const [docTypes,setDocTypes]=useState([]);const [vendorTypes,setVendorTypes]=useState([]);const [inspItems,setInspItems]=useState([]);
  const [users,setUsers]=useState([]);
  // Diesel module state
  const [dieselReadingsRaw,setDieselReadings]=useState([]);
  const [dieselPurchases,setDieselPurchases]=useState([]);
  const [dieselDistributions,setDieselDistributions]=useState([]);
  const [genBaselines,setGenBaselines]=useState([]);
  const [nepaPeriodLogs,setNepaPeriodLogs]=useState([]);
  const [dieselTransfers,setDieselTransfers]=useState([]);
  const [meterChanges,setMeterChanges]=useState([]);const [meterChangesReady,setMeterChangesReady]=useState(false);
  const dieselReadings=useMemo(()=>markMeterChanges(withTankUsed(dieselReadingsRaw,dieselTransfers,generators,genBaselines),meterChanges),[dieselReadingsRaw,dieselTransfers,generators,genBaselines,meterChanges]);
  const [dieselLocks,setDieselLocks]=useState([]);
  const [appSettings,setAppSettings]=useState({diesel_auto_lock_days:1,diesel_require_photo_backdated:true});
  const canEdit=user?.role==="Super Admin"||user?.role==="Fleet Manager";
  // Group list shown in the vehicle form, bulk-assign bar, Reports filter and Settings.
  const [docUploads,setDocUploads]=useState({fuel:false,wo:false,papers:false});
  // Power on/off log (last 120 days). powerReady stays false until the
  // 20261006_power_periods migration has been run, which hides the log.
  const [powerPeriods,setPowerPeriods]=useState([]);
  const [powerReady,setPowerReady]=useState(false);
  // Main tank readings + tanker loadings (Daily stock tab). depotReady stays
  // false until 20261007_depot_stock.sql has been run.
  const [stockChecks,setStockChecks]=useState([]);
  const [tankerLoads,setTankerLoads]=useState([]);
  const [depotReady,setDepotReady]=useState(false);
  // Purchase destination / delivery source columns (20261008_diesel_routes.sql);
  // until they exist the forms keep the old behaviour and save payloads are unchanged.
  const [routesReady,setRoutesReady]=useState(false);
  const [pansReady,setPansReady]=useState(false);   // diesel_readings.pans_fired (20261015_oven_pans.sql)
  const [storeTransfersReady,setStoreTransfersReady]=useState(false);   // 20261010_store_transfers.sql
  // Accepted diesel losses (20261009_diesel_losses.sql). Loaded on their own so a
  // missing table never hides the rest of the Daily stock tab.
  const [dieselLosses,setDieselLosses]=useState([]);
  // Cooking gas cylinders (20261012_gas_cylinders.sql); gasReady hides the page until it is run.
  const [gasCylinders,setGasCylinders]=useState([]);
  const [gasReady,setGasReady]=useState(false);
  // Gas bought by the fleet manager and sent to stores (20261014_gas_supply.sql).
  // Until it is run gasSupplyReady is false and stores keep adding their own cylinders.
  const [gasPurchases,setGasPurchases]=useState([]);
  const [gasSupplyReady,setGasSupplyReady]=useState(false);
  const [gasCounts,setGasCounts]=useState([]);   // main office counts (20261020_gas_stock_counts.sql)
  const [gasCountsReady,setGasCountsReady]=useState(false);
  useEffect(()=>{if(!user?.uid)return;let live=true;(async()=>{
    try{const rows=await db.getGasCylinders();if(live){setGasCylinders(rows.map(toGAS));setGasReady(true);}}
    catch(e){console.warn("Cooking gas not available:",e?.message);if(live)setGasReady(false);}
    try{const rows=await db.getGasPurchases();if(live){setGasPurchases(rows.map(toGP));setGasSupplyReady(true);}}
    catch(e){console.warn("Gas purchases not available:",e?.message);if(live)setGasSupplyReady(false);}
    try{const rows=await db.getGasStockCounts();if(live){setGasCounts(rows.map(toGSC));setGasCountsReady(true);}}
    catch(e){console.warn("Gas stock counts not available:",e?.message);if(live)setGasCountsReady(false);}
  })();return()=>{live=false;};},[user?.uid]);
  // Hour meter changes (20261216_meter_changes.sql); not ready until it is run.
  useEffect(()=>{if(!user?.uid)return;let live=true;(async()=>{
    try{const rows=await db.getMeterChanges();if(live){setMeterChanges(rows.map(toMC));setMeterChangesReady(true);}}
    catch(e){console.warn("Meter changes not available:",e?.message);if(live)setMeterChangesReady(false);}
  })();return()=>{live=false;};},[user?.uid]);
  // NEPA (PHCN) supply hours (20261117_nepa_supply.sql); not ready until it is run.
  const [nepaSupply,setNepaSupply]=useState([]);const [nepaSupplyReady,setNepaSupplyReady]=useState(false);
  useEffect(()=>{if(!user?.uid)return;let live=true;(async()=>{
    try{const rows=await db.getNepaSupply();if(live){setNepaSupply(rows.map(toNS));setNepaSupplyReady(true);}}
    catch(e){console.warn("NEPA supply hours not available:",e?.message);if(live)setNepaSupplyReady(false);}
  })();return()=>{live=false;};},[user?.uid]);
  // Fleet imprest (20261027_imprest.sql); imprestReady stays false until it is run.
  const [imprest,setImprest]=useState([]);
  const [imprestChain,setImprestChain]=useState(IMP_DEFAULT_CHAIN);
  const [imprestReady,setImprestReady]=useState(false);
  const [imprestCash,setImprestCash]=useState([]);   // cash collected (20261027_imprest_cash.sql)
  const [imprestCashReady,setImprestCashReady]=useState(false);
  const [imprestReq,setImprestReq]=useState([]);   // cash requests (20261102_imprest_requests.sql)
  const [imprestReqReady,setImprestReqReady]=useState(false);
  const [imprestCarry,setImprestCarry]=useState(false);   // overspend brought forward as a negative balance (20261106_imprest_overspend_bf.sql)
  useEffect(()=>{if(!user?.uid||!impCanSee(user))return;let live=true;(async()=>{
    try{const rows=await db.getImprestVouchers();const ch=await db.getImprestChain();const oc=await supabase.from("imprest_config").select("overspend_carried").limit(1);
      if(live){setImprest(rows.map(toIV));if(Array.isArray(ch)&&ch.length)setImprestChain(ch);setImprestCarry(!oc.error);setImprestReady(true);}}
    catch(e){console.warn("Imprest not available:",e?.message);if(live)setImprestReady(false);}
    try{const rows=await db.getImprestCash();if(live){setImprestCash(rows.map(toIC));setImprestCashReady(true);}}
    catch(e){console.warn("Imprest cash not available:",e?.message);if(live)setImprestCashReady(false);}
    try{const rows=await db.getImprestRequests();if(live){setImprestReq(rows.map(toIR));setImprestReqReady(true);}}
    catch(e){console.warn("Imprest cash requests not available:",e?.message);if(live)setImprestReqReady(false);}
  })();return()=>{live=false;};},[user?.uid,user?.role]);
  // menu badge: vouchers at this user's approval step (+ sent back, for the fleet office)
  const impBadge=imprestReady?imprest.filter(v=>v.status==="in_approval"&&v.chain[v.step]===user?.role).length+(isImpOffice(user)?imprest.filter(v=>v.status==="returned").length:0)
    +imprestReq.filter(r=>r.status==="in_approval"&&r.chain[r.step]===user?.role).length+(isImpOffice(user)?imprestReq.filter(r=>r.status==="returned").length:0)
    +(user?.role==="HQ Accounts"?imprestReq.filter(r=>impCanGive(r,imprest,imprestCash)).length:0):0;
  const imprestAlerts=useMemo(()=>{if(!imprestReady)return[];const out=[];const role=user?.role;
    const mine=imprest.filter(v=>v.status==="in_approval"&&v.chain[v.step]===role);if(mine.length)out.push(`${mine.length} imprest voucher${mine.length>1?"s":""} waiting for you to approve`);
    const wk=impMonday(ngDate(Date.now()));
    if(isImpOffice(user)){const back=imprest.filter(v=>v.status==="returned");if(back.length)out.push(`Imprest sent back to the fleet office: ${back.map(impName).join("; ")}`);
      const late=imprest.filter(v=>v.kind==="weekly"&&v.status==="draft"&&v.weekStart<wk);if(late.length)out.push(`Imprest not submitted yet for the week is over: ${late.map(impName).join("; ")}`);}
    const reqMine=imprestReq.filter(r=>r.status==="in_approval"&&r.chain[r.step]===role);if(reqMine.length)out.push(`${reqMine.length} imprest cash request${reqMine.length>1?"s":""} waiting for you to approve`);
    const wkTxt=w=>fmtDayLabel(w).replace(/^\S+ /,"");
    if(isImpOffice(user)){const rb=imprestReq.filter(r=>r.status==="returned");if(rb.length)out.push(`Cash request sent back to the fleet office: ${rb.map(r=>fmt(r.amount)+" for the week of "+wkTxt(r.weekStart)).join("; ")}`);}
    if(impCashRole(user)){const give=imprestReq.filter(r=>impCanGive(r,imprest,imprestCash));if(give.length)out.push(`Imprest cash approved - give it and post it: ${give.map(r=>fmt(r.approvedAmount)+" for the week of "+wkTxt(r.weekStart)).join("; ")}`);}
    if(imprestReqReady){if(isImpOffice(user)&&imprest.some(v=>v.kind==="weekly"&&v.weekStart===wk&&v.status!=="approved")&&!imprestCash.some(c=>c.weekStart===wk)&&!imprestReq.some(r=>r.weekStart===wk))out.push("No cash requested yet for this week's imprest");}
    else if(impCashRole(user)&&imprestCashReady&&imprest.some(v=>v.kind==="weekly"&&v.weekStart===wk)&&!imprestCash.some(c=>c.weekStart===wk))out.push("No cash recorded yet for this week's imprest");
    return out;},[imprest,imprestCash,imprestReq,imprestReady,imprestCashReady,imprestReqReady,user?.role]);   // eslint-disable-line
  // the approver roles open on Imprest after logging in
  const impLanded=useRef(false);
  useEffect(()=>{if(impLanded.current||!imprestReady||!IMP_APPROVER_ROLES.includes(user?.role))return;impLanded.current=true;if(location.pathname==="/")navigate("/imprest");},[imprestReady,user?.role]);   // eslint-disable-line
  // gas sent to this store and not accepted yet (badge on the menu)
  const gasToAccept=user?.role==="Store Staff"?(gasCylinders||[]).filter(c=>c.received===false&&c.storeLoc===user?.store_location).length:0;
  const [lossesReady,setLossesReady]=useState(false);
  useEffect(()=>{if(!user?.uid)return;let live=true;(async()=>{
    try{const rows=await db.getDieselLosses();if(live){setDieselLosses(rows.map(toLOSS));setLossesReady(true);}}
    catch(e){console.warn("Accepted losses not available:",e?.message);if(live)setLossesReady(false);}
  })();return()=>{live=false;};},[user?.uid]);
  // Main tank / tanker variance for the Dashboard's Needs attention list.
  const dieselLedger=useMemo(()=>depotReady?depotLedger({checks:stockChecks,loads:tankerLoads,purchases:dieselPurchases,deliveries:dieselDistributions,losses:dieselLosses,today:ngDate(Date.now())}):null,[depotReady,stockChecks,tankerLoads,dieselPurchases,dieselDistributions,dieselLosses]);
  const dieselStock=useMemo(()=>({losses:dieselLosses,ledger:dieselLedger}),[dieselLosses,dieselLedger]);   // the store pages' "paid for from" uses the same books
  const depotAlert=useMemo(()=>{if(!dieselLedger)return null;const l=dieselLedger;
    const lc=l.counts&&l.counts.length?l.counts[l.counts.length-1].date:null;
    return{net:l.netVar||0,date:lc};},[dieselLedger]);
  useEffect(()=>{if(!user?.uid)return;let live=true;(async()=>{
    const[a,b,c,d]=await Promise.all([supabase.from("diesel_purchases").select("destination").limit(1),supabase.from("diesel_distributions").select("source").limit(1),supabase.from("diesel_transfers").select("dest_store").limit(1),supabase.from("diesel_readings").select("pans_fired").limit(1)]);
    if(live){setRoutesReady(!a.error&&!b.error);setStoreTransfersReady(!c.error);setPansReady(!d.error);}
  })();return()=>{live=false;};},[user?.uid]);
  useEffect(()=>{if(!user?.uid)return;let live=true;(async()=>{
    try{const[c,l]=await Promise.all([db.getStockChecks(),db.getTankerLoads()]);if(live){setStockChecks(c.map(toSC));setTankerLoads(l.map(toTL));setDepotReady(true);}}
    catch(e){console.warn("Main tank / tanker log not available:",e?.message);if(live)setDepotReady(false);}
  })();return()=>{live=false;};},[user?.uid]);
  useEffect(()=>{if(!user?.uid)return;let live=true;(async()=>{
    try{const rows=await db.getPowerPeriods(isoDaysAgo(120));if(live){setPowerPeriods(rows.map(toPW));setPowerReady(true);}}
    catch(e){console.warn("Power on/off log not available:",e?.message);if(live)setPowerReady(false);}
  })();return()=>{live=false;};},[user?.uid]);
  useEffect(()=>{let live=true;(async()=>{
    const probe=async(t,c)=>{const{error}=await supabase.from(t).select(c).limit(1);return !error;};
    const[fuel,wo,papers]=await Promise.all([probe("fuel_logs","receipt_path"),probe("work_orders","invoice_path"),probe("papers","doc_path")]);
    if(live)setDocUploads({fuel,wo,papers});
  })();return()=>{live=false;};},[]);
  const vehicleGroups=mergeVehicleGroups(appSettings,vehicles);
  const saveVehicleGroups=async(list)=>{
    const clean=[...new Set((list||[]).map(g=>String(g).trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
    setAppSettings(prev=>({...prev,vehicle_groups:clean}));
    try{await db.setAppSetting("vehicle_groups",clean,user?.uid);}catch(e){console.error("saveVehicleGroups:",e);}
    return clean;
  };
  const isStoreStaff=user?.role==="Store Staff";

  const loadAllData=useCallback(async()=>{
    try{
      // Warm up the auth token ONCE before firing the ~23 concurrent table
      // fetches below. If the access token is expired, this triggers a single
      // coordinated refresh while nothing else is contending for the auth lock
      // — so the bulk fetches run with a fresh, cached token and never trigger
      // a mid-load refresh that would hold the lock and get stolen/aborted.
      await supabase.auth.getSession();
      const [v,g,d,wo,fl,ol,vn,p,ins,sr,loc,dt,vt,ii,pr,dr,dp,dd,gb,npl,dlk,as,dtr]=await Promise.all([
        db.getVehicles(),db.getGenerators(),db.getDrivers(),db.getWorkOrders(),
        db.getFuelLogs(),db.getOdoLog(),db.getVendors(),db.getPapers(),
        db.getInspections(),db.getSvcReminders(),db.getLocations(),
        db.getDocTypes(),db.getVendorTypes(),db.getInspItems(),db.getProfiles(),
        db.getDieselReadings(),db.getDieselPurchases(),db.getDieselDistributions(),
        db.getGeneratorBaselines(),db.getNepaPeriodLogs(),db.getDieselLocks(),db.getAppSettings(),
        db.getDieselTransfers()
      ]);
      setVehicles(v.map(toV));setGenerators(g.map(toG));setDrivers(d);setWorkOrders(wo.map(toWO));
      setFuelLogs(fl.map(toFL));setOdoLog(ol.map(toOdo));setVendors(vn);setPapers(p.map(toP));
      setInspections(ins);setSvcReminders(sr.map(toSR));
      setLocations(loc.map(l=>l.name));setDocTypes(dt.map(d=>d.name));setVendorTypes(vt.map(t=>t.name));
      setInspItems(ii.map(i=>i.name));setUsers(pr);
      setDieselReadings(dr.map(toDR));setDieselPurchases(dp.map(toDP));
      setDieselDistributions(dd.map(toDD));setGenBaselines(gb);
      setNepaPeriodLogs((npl||[]).map(toNPL));setDieselLocks((dlk||[]).map(toLOCK));
      setDieselTransfers((dtr||[]).map(toDT));
      const settingsObj={diesel_auto_lock_days:1,diesel_require_photo_backdated:true};
      (as||[]).forEach(row=>{settingsObj[row.key]=row.value;});
      setAppSettings(settingsObj);
      console.log("FleetPro: Data loaded",{v:v.length,g:g.length,fl:fl.length,wo:wo.length,dr:dr.length,npl:(npl||[]).length});
    }catch(e){console.error("FleetPro: Error loading data",e);}
  },[]);

  useEffect(()=>{
    supabase.auth.getSession().then(async({data:{session}})=>{
      if(session){
        try{const profile=await getProfile(session.user.id);setUser({...profile,uid:session.user.id});await loadAllData();}
        catch(e){console.error("Auth error:",e);}
      }
      setAuthLoading(false);
    }).catch(e=>{console.error("Session error:",e);setAuthLoading(false);});
    const{data:{subscription}}=supabase.auth.onAuthStateChange(async(event,session)=>{
      if(event==='SIGNED_OUT'){setUser(null);}
    });
    return()=>subscription.unsubscribe();
  },[loadAllData]);

  const handleLogin=async(profile)=>{setUser(profile);await loadAllData();};
  const handleLogout=async()=>{await signOut();setUser(null);};
  
  if(authLoading) return <div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",background:"#F4F4F4",fontFamily:"'DM Sans',sans-serif"}}><div style={{textAlign:"center"}}><div style={{width:32,height:32,border:"3px solid #E0E0E0",borderTop:"3px solid "+P,borderRadius:"50%",animation:"spin 1s linear infinite"}}/><div style={{marginTop:12,fontSize:14,color:"#8D8D8D"}}>Loading FleetPro...</div></div><style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style></div>;
  if(!user) return <LoginPage onLogin={handleLogin}/>;
  const sw=mob?0:(col?64:240);const titles={dashboard:"Dashboard",diesel:"Diesel Log","diesel-mgmt":"Diesel Management",vehicles:"Vehicles",generators:"Generators",drivers:"Drivers",fuel:"Fuel & Energy",workorders:"Work Orders",papers:"Vehicle Papers",service:"Service Reminders",inspections:"Daily Inspections",vendors:"Vendors",reports:"Reports",settings:"Settings"};
  return(<div style={{minHeight:"100vh",background:"#F7F8FC",fontFamily:"'DM Sans',system-ui,sans-serif"}}><link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap" rel="stylesheet"/>
    {mob&&showNav&&<div onClick={()=>setShowNav(false)} style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.5)",zIndex:998}}/>}
    <div style={{width:mob?280:(col?64:240),minHeight:"100vh",background:"linear-gradient(180deg,#0F1A2E 0%,#162D50 100%)",position:"fixed",left:mob?(showNav?0:-280):0,top:0,zIndex:999,transition:mob?"left 0.25s ease":"width 0.2s",overflow:"hidden",boxShadow:mob&&showNav?"4px 0 20px rgba(0,0,0,0.3)":"none"}}>
      <div style={{padding:col&&!mob?"18px 12px":"18px 20px",display:"flex",alignItems:"center",gap:10,borderBottom:"1px solid rgba(255,255,255,0.06)"}}><div style={{width:34,height:34,borderRadius:8,background:`linear-gradient(135deg,${P},#4589FF)`,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}><Truck size={18} color="#fff"/></div>{(!col||mob)&&<div><div style={{fontSize:16,fontWeight:700,color:"#fff"}}>FleetPro</div><div style={{fontSize:9,color:"rgba(255,255,255,0.4)",textTransform:"uppercase",letterSpacing:"0.06em"}}>Fleet Management</div></div>}</div>
      <nav style={{padding:"10px 8px",display:"flex",flexDirection:"column",gap:2,overflowY:"auto",maxHeight:"calc(100vh - 120px)"}}>{(()=>{const items=NAV.filter(item=>(item.id!=="gas"||gasReady)&&(item.id!=="imprest"||(impCanSee(user)&&(imprestReady||user?.role==="Super Admin")))&&(isStoreStaff?["staff-dashboard","diesel","diesel-mgmt","generators","gas","settings"].includes(item.id):true));return items.map((item,idx)=>{const active=page===item.id;const Icon=item.icon;const newGroup=idx===0||items[idx-1].group!==item.group;return(<div key={item.id}>{newGroup&&((!col||mob)?<div style={{fontSize:9,fontWeight:700,letterSpacing:"0.12em",color:"rgba(255,255,255,0.25)",padding:idx===0?"2px 12px 4px":"12px 12px 4px",textTransform:"uppercase"}}>{item.group}</div>:idx>0&&<div style={{height:1,background:"rgba(255,255,255,0.08)",margin:"8px 6px"}}/>)}<button onClick={()=>{setPage(item.id);if(mob)setShowNav(false);}} style={{display:"flex",alignItems:"center",gap:10,padding:"10px 12px",borderRadius:8,border:"none",cursor:"pointer",width:"100%",textAlign:"left",background:active?"rgba(15,98,254,0.15)":"transparent",color:active?"#78A9FF":"rgba(255,255,255,0.5)",fontSize:13,fontWeight:active?600:400,position:"relative"}}>{active&&<div style={{position:"absolute",left:0,top:"50%",transform:"translateY(-50%)",width:3,height:18,borderRadius:2,background:P}}/>}<Icon size={17} style={{flexShrink:0}}/>{(!col||mob)&&item.label}{item.id==="gas"&&gasToAccept>0&&<span title="Gas sent to you - accept it" style={{marginLeft:"auto",minWidth:18,height:18,borderRadius:9,background:"#E8590C",color:"#fff",fontSize:10,fontWeight:700,display:"inline-flex",alignItems:"center",justifyContent:"center",padding:"0 5px"}}>{gasToAccept}</span>}{item.id==="imprest"&&impBadge>0&&<span title="Imprest waiting for you" style={{marginLeft:"auto",minWidth:18,height:18,borderRadius:9,background:"#DA1E28",color:"#fff",fontSize:10,fontWeight:700,display:"inline-flex",alignItems:"center",justifyContent:"center",padding:"0 5px"}}>{impBadge}</span>}</button></div>);});})()}</nav>
      {!mob&&<div style={{position:"absolute",bottom:0,left:0,right:0,padding:"10px 8px",borderTop:"1px solid rgba(255,255,255,0.06)"}}><button onClick={()=>setCol(!col)} style={{display:"flex",alignItems:"center",justifyContent:"center",gap:6,padding:8,borderRadius:7,border:"none",cursor:"pointer",width:"100%",background:"rgba(255,255,255,0.04)",color:"rgba(255,255,255,0.35)",fontSize:12}}>{col?<ChevronRight size={15}/>:<><ChevronLeft size={15}/> Collapse</>}</button></div>}
    </div>
    <header style={{height:56,background:"#fff",borderBottom:"1px solid #E8ECF1",display:"flex",alignItems:"center",justifyContent:"space-between",padding:mob?"0 12px":"0 24px",position:"sticky",top:0,zIndex:50,marginLeft:sw,transition:"margin-left 0.2s"}}>
      <div style={{display:"flex",alignItems:"center",gap:8}}>
        {mob&&<button onClick={()=>setShowNav(true)} style={{background:"none",border:"none",cursor:"pointer",padding:4,display:"flex"}}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#161616" strokeWidth="2"><path d="M3 12h18M3 6h18M3 18h18"/></svg></button>}
        <h1 style={{fontSize:mob?15:17,fontWeight:700,margin:0}}>{titles[page]}</h1>
        {!mob&&<span style={{fontSize:11,color:"#8D8D8D"}}>{new Date().toLocaleDateString("en-NG",{month:"short",day:"numeric",year:"numeric"})}</span>}
      </div>
      <div style={{display:"flex",alignItems:"center",gap:8}}>
        {!mob&&<div style={{display:"flex",alignItems:"center",gap:6,padding:"7px 12px",borderRadius:8,background:"#F4F4F4",width:200}}><Search size={14} color="#8D8D8D"/><input placeholder="Search..." style={{border:"none",outline:"none",background:"transparent",fontSize:12,width:"100%",fontFamily:"inherit"}}/></div>}
        <div style={{position:"relative"}}><button onClick={()=>setShowUserMenu(!showUserMenu)} style={{display:"flex",alignItems:"center",gap:6,background:"none",border:"none",cursor:"pointer",padding:"4px 8px",borderRadius:8}}><div style={{width:32,height:32,borderRadius:"50%",background:`linear-gradient(135deg,${P},#6929C4)`,display:"flex",alignItems:"center",justifyContent:"center",color:"#fff",fontSize:11,fontWeight:700}}>{user.avatar}</div>{!mob&&<div style={{textAlign:"left"}}><div style={{fontSize:12,fontWeight:600,color:"#161616"}}>{user.name}</div><div style={{fontSize:10,color:user.role==="Super Admin"?"#DA1E28":user.role==="Fleet Manager"?P:"#8D8D8D",fontWeight:600}}>{user.role}</div></div>}</button>{showUserMenu&&(<div style={{position:"absolute",top:"100%",right:0,background:"#fff",border:"1.5px solid #E0E0E0",borderRadius:10,marginTop:6,width:200,boxShadow:"0 8px 24px rgba(0,0,0,0.12)",zIndex:999,overflow:"hidden"}}><div style={{padding:"14px 16px",borderBottom:"1px solid #F4F4F4"}}><div style={{fontSize:13,fontWeight:600}}>{user.name}</div><div style={{fontSize:11,color:"#8D8D8D"}}>{user.email}</div><div style={{display:"inline-block",marginTop:4,fontSize:10,fontWeight:600,padding:"2px 8px",borderRadius:10,background:user.role==="Super Admin"?"#DA1E2818":user.role==="Fleet Manager"?"#0F62FE18":"#8D8D8D18",color:user.role==="Super Admin"?"#DA1E28":user.role==="Fleet Manager"?P:"#8D8D8D"}}>{user.role}</div></div><button onClick={()=>{handleLogout();setShowUserMenu(false);}} style={{display:"flex",alignItems:"center",gap:8,width:"100%",padding:"12px 16px",background:"none",border:"none",cursor:"pointer",fontSize:12,fontWeight:600,color:"#DA1E28"}}><LogOut size={14}/>Sign Out</button></div>)}</div>
      </div>
    </header>
    <main style={{marginLeft:sw,padding:mob?"14px 10px":"20px 24px",transition:"margin-left 0.2s",minHeight:"calc(100vh - 56px)"}}>
      <Routes>
        <Route path="/" element={isStoreStaff?<Navigate to="/staff-dashboard" replace/>:<DashPage vehicles={vehicles} generators={generators} workOrders={workOrders} go={setPage} fuelLogs={fuelLogs} dieselReadings={dieselReadings} dieselPurchases={dieselPurchases} dieselDistributions={dieselDistributions} dieselTransfers={dieselTransfers} papers={papers} svcReminders={svcReminders} depotAlert={depotAlert} gasCylinders={gasCylinders} imprestAlerts={imprestAlerts}/>}/>
        <Route path="/diesel" element={<DieselLogPage generators={generators} setGenerators={setGenerators} dieselReadings={dieselReadings} setDieselReadings={setDieselReadings} dieselDistributions={dieselDistributions} setDieselDistributions={setDieselDistributions} dieselPurchases={dieselPurchases} dieselStock={dieselStock} user={user} locations={locations} odoLog={odoLog} setOdoLog={setOdoLog} genBaselines={genBaselines} setGenBaselines={setGenBaselines} nepaPeriodLogs={nepaPeriodLogs} setNepaPeriodLogs={setNepaPeriodLogs} dieselLocks={dieselLocks} appSettings={appSettings} vehicles={vehicles} dieselTransfers={dieselTransfers} setDieselTransfers={setDieselTransfers} powerPeriods={powerPeriods} setPowerPeriods={setPowerPeriods} powerReady={powerReady} storeTransfersReady={storeTransfersReady} pansReady={pansReady} meterChanges={meterChanges} meterChangesReady={meterChangesReady}/>}/>
        <Route path="/staff-dashboard" element={<StaffDashboardPage generators={generators} dieselReadings={dieselReadings} setDieselReadings={setDieselReadings} dieselDistributions={dieselDistributions} setDieselDistributions={setDieselDistributions} dieselPurchases={dieselPurchases} dieselStock={dieselStock} user={user} dieselTransfers={dieselTransfers} setDieselTransfers={setDieselTransfers} storeTransfersReady={storeTransfersReady} gasCylinders={gasCylinders} setGasCylinders={setGasCylinders} gasSupplyReady={gasSupplyReady}/>}/>
        <Route path="/diesel-mgmt" element={<DieselMgmtPage dieselPurchases={dieselPurchases} setDieselPurchases={setDieselPurchases} dieselDistributions={dieselDistributions} setDieselDistributions={setDieselDistributions} locations={locations} vendors={vendors} user={user} dieselReadings={dieselReadings} setDieselReadings={setDieselReadings} generators={generators} genBaselines={genBaselines} setGenBaselines={setGenBaselines} dieselTransfers={dieselTransfers} setDieselTransfers={setDieselTransfers} vehicles={vehicles} powerPeriods={powerPeriods} nepaPeriodLogs={nepaPeriodLogs} stockChecks={stockChecks} setStockChecks={setStockChecks} tankerLoads={tankerLoads} setTankerLoads={setTankerLoads} depotReady={depotReady} routesReady={routesReady} losses={dieselLosses} setLosses={setDieselLosses} lossesReady={lossesReady} nepaSupply={nepaSupply} setNepaSupply={setNepaSupply} nepaSupplyReady={nepaSupplyReady}/>}/>
        <Route path="/vehicles" element={<VehiclesPage vehicles={vehicles} setVehicles={setVehicles} locations={locations} vehicleGroups={vehicleGroups} saveVehicleGroups={saveVehicleGroups} fuelLogs={fuelLogs} workOrders={workOrders} inspections={inspections} papers={papers} svcReminders={svcReminders} canEdit={canEdit} odoLog={odoLog} setOdoLog={setOdoLog}/>}/>
        <Route path="/snap" element={<div style={{maxWidth:500,margin:"20px auto"}}><MeterSnap generators={generators} setGenerators={setGenerators} odoLog={odoLog} setOdoLog={setOdoLog}/></div>}/>
        <Route path="/generators" element={<GenPage generators={isStoreStaff?generators.filter(g=>g.loc===user?.store_location):generators} setGenerators={setGenerators} locations={locations} fuelLogs={fuelLogs} canEdit={canEdit} odoLog={odoLog} setOdoLog={setOdoLog} dieselReadings={dieselReadings} meterChanges={meterChanges} setMeterChanges={setMeterChanges} meterChangesReady={meterChangesReady} isSuper={user?.role==="Super Admin"}/>}/>
        <Route path="/drivers" element={<DriversPage drivers={drivers} setDrivers={setDrivers} canEdit={canEdit}/>}/>
        <Route path="/fuel" element={<FuelPage docUploads={docUploads.fuel} fuelLogs={fuelLogs} setFuelLogs={setFuelLogs} vehicles={vehicles} generators={generators} canEdit={canEdit} odoLog={odoLog} setOdoLog={setOdoLog} vendors={vendors}/>}/>
        <Route path="/workorders" element={<WOPage docUploads={docUploads.wo} workOrders={workOrders} setWorkOrders={setWorkOrders} vehicles={vehicles} generators={generators} vendors={vendors} canEdit={canEdit}/>}/>
        <Route path="/papers" element={<PapersPage docUploads={docUploads.papers} vehicles={vehicles} papers={papers} setPapers={setPapers} canEdit={canEdit} docTypes={docTypes} setDocTypes={setDocTypes}/>}/>
        <Route path="/service" element={<ServicePage vehicles={vehicles} svcReminders={svcReminders} setSvcReminders={setSvcReminders} canEdit={canEdit}/>}/>
        <Route path="/inspections" element={<InspectionPage vehicles={vehicles} drivers={drivers} inspections={inspections} setInspections={setInspections} canEdit={canEdit} inspItems={inspItems} setInspItems={setInspItems}/>}/>
        <Route path="/vendors" element={<VendorsPage vendors={vendors} setVendors={setVendors} vendorTypes={vendorTypes} canEdit={canEdit}/>}/>
        <Route path="/reports" element={<ReportsPage vehicles={vehicles} generators={generators} vehicleGroups={vehicleGroups} drivers={drivers} workOrders={workOrders} fuelLogs={fuelLogs} dieselReadings={dieselReadings} dieselPurchases={dieselPurchases} dieselDistributions={dieselDistributions} dieselTransfers={dieselTransfers} gasCylinders={gasCylinders} genBaselines={genBaselines} powerPeriods={powerPeriods} nepaPeriodLogs={nepaPeriodLogs} nepaSupply={nepaSupply} nepaSupplyReady={nepaSupplyReady} user={user}/>}/>
        <Route path="/live-map" element={isStoreStaff?<Navigate to="/staff-dashboard" replace/>:<LiveMapPage/>}/>
        <Route path="/imprest" element={impCanSee(user)?<ImprestPage user={user} users={users} vouchers={imprest} setVouchers={setImprest} cash={imprestCash} setCash={setImprestCash} cashReady={imprestCashReady} requests={imprestReq} setRequests={setImprestReq} requestsReady={imprestReqReady} chain={imprestChain} vehicles={vehicles} drivers={drivers} docReady={!!(docUploads.fuel||docUploads.wo||docUploads.papers)} ready={imprestReady} carry={imprestCarry}/>:<Navigate to="/" replace/>}/>
        <Route path="/gas" element={<GasPage user={user} locations={locations} gasCylinders={gasCylinders} setGasCylinders={setGasCylinders} gasReady={gasReady} gasPurchases={gasPurchases} setGasPurchases={setGasPurchases} supplyReady={gasSupplyReady} gasCounts={gasCounts} setGasCounts={setGasCounts} countsReady={gasCountsReady}/>}/>
        <Route path="/settings" element={<SettingsPage locations={locations} setLocations={setLocations} vehicleGroups={vehicleGroups} saveVehicleGroups={saveVehicleGroups} vendorTypes={vendorTypes} setVendorTypes={setVendorTypes} users={users} setUsers={setUsers} user={user} setUser={setUser} appSettings={appSettings} setAppSettings={setAppSettings} dieselLocks={dieselLocks} setDieselLocks={setDieselLocks} imprestChain={imprestChain} setImprestChain={setImprestChain} imprestReady={imprestReady}/>}/>
        <Route path="*" element={<Navigate to="/" replace/>}/>
      </Routes>
    </main>
  </div>);
}

export default function FleetProApp(){return <BrowserRouter><FleetProAppInner/></BrowserRouter>;}
