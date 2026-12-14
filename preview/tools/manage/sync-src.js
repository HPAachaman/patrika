import {initializeApp} from 'firebase/app';
import {initializeAuth,indexedDBLocalPersistence,browserLocalPersistence,browserPopupRedirectResolver,GoogleAuthProvider,signInWithPopup,onAuthStateChanged,sendSignInLinkToEmail,isSignInWithEmailLink,signInWithEmailLink,signOut,deleteUser} from 'firebase/auth';
import {getFirestore,doc,runTransaction,deleteDoc,collection,getDocs,getDoc,setDoc,increment,connectFirestoreEmulator} from 'firebase/firestore/lite';
import {connectAuthEmulator} from 'firebase/auth';
const cfg={apiKey:"AIzaSyD9dT6crjG2ag5M90BVTbemQ-IakDJlZqA",authDomain:"hp-aachaman.firebaseapp.com",projectId:"hp-aachaman",storageBucket:"hp-aachaman.firebasestorage.app",messagingSenderId:"5901142494",appId:"1:5901142494:web:6b182b02a3abed03f6f54f"};
const app=initializeApp(cfg);
const auth=initializeAuth(app,{persistence:[indexedDBLocalPersistence,browserLocalPersistence],popupRedirectResolver:browserPopupRedirectResolver});
const db=getFirestore(app);
const EMU=localStorage.getItem('hpa.emu');if(EMU){connectAuthEmulator(auth,'http://'+EMU+':9099',{disableWarnings:true});connectFirestoreEmulator(db,EMU,8080)}
let readyRes;const ready=new Promise(r=>readyRes=r);
const cid=p=>p.replace(/^(\.\.\/)+/,'').replace(/\//g,'|');
const PART=280000; // chars per Firestore doc (Gujarati is 3 bytes/char; doc limit 1 MiB)
let H=null,user=null,dirty=false,busy=false,timer=0,lastAt=0,listeners=[];
const emit=()=>listeners.forEach(f=>{try{f(api.state())}catch(e){}});
const syncNow=async()=>{
  if(!user||!H)return;if(!navigator.onLine){dirty=true;emit();return}
  if(busy){dirty=true;return}busy=true;dirty=false;
  try{const ref=doc(db,'users',user.uid);let changed=false;
    await runTransaction(db,async tx=>{const s=await tx.get(ref);const remote=s.exists()?JSON.parse(s.data().data||'{}'):{};
      const before=JSON.stringify(H.snapshot().hl.length+'|'+JSON.stringify(H.snapshot().pos));
      const m=H.mergeData(H.snapshot(),remote);H.applyData(m);
      changed=before!==JSON.stringify(H.snapshot().hl.length+'|'+JSON.stringify(H.snapshot().pos));
      tx.set(ref,{data:JSON.stringify({app:'patrika',v:1,...m}),at:Date.now()})});
    lastAt=Date.now();api.error='';if(changed&&H.onRemote)H.onRemote()}
  catch(e){console.error(e);dirty=true;api.error=String(e&&e.code||e)}
  busy=false;emit();if(dirty)setTimeout(syncNow,4000)};
const api={error:'',
  init(h){H=h},
  state:()=>({user:user?{email:user.email,name:user.displayName}:null,busy,dirty,lastAt,error:api.error}),
  on(f){listeners.push(f)},
  touch(){if(!user)return;dirty=true;clearTimeout(timer);timer=setTimeout(syncNow,15000)},
  syncNow,
  async google(){const p=new GoogleAuthProvider();p.setCustomParameters({prompt:'select_account'});await signInWithPopup(auth,p)},
  async sendLink(email){localStorage.setItem('patrika.signinEmail',email);await sendSignInLinkToEmail(auth,email,{url:location.origin+location.pathname,handleCodeInApp:true})},
  isLink:l=>isSignInWithEmailLink(auth,l),
  async finishLink(link,email){email=email||localStorage.getItem('patrika.signinEmail');if(!email)throw new Error('need-email');await signInWithEmailLink(auth,email,link);localStorage.removeItem('patrika.signinEmail')},
  async signOut(){await syncNow();await signOut(auth)},
  async stats(){const q=await getDocs(collection(db,'stats'));return q.docs.map(d=>({id:d.id,...d.data()}))},
  ready,
  async refresh(){if(user)await user.getIdToken(true)},
  async bump(day,keys){await setDoc(doc(db,'stats',day),Object.fromEntries(keys.map(k=>[k,increment(1)])),{merge:true})},
  async isReader(email){try{const d=await getDoc(doc(db,'readers',String(email).toLowerCase()));return d.exists()?(d.data()||{}):false}catch(e){if(e&&e.code==='permission-denied')return false;throw e}},
  async readers(){const q=await getDocs(collection(db,'readers'));return q.docs.map(d=>({email:d.id,...d.data()}))},
  async addReader(email,name,g){await setDoc(doc(db,'readers',String(email).trim().toLowerCase()),{name:name||'',at:Date.now(),...(g==='general'?{g:'general'}:{})})},
  async setReaderGroup(email,g){await setDoc(doc(db,'readers',String(email).toLowerCase()),{g:g==='general'?'general':'full'},{merge:true})},
  async setAcl(map){await setDoc(doc(db,'content','_acl'),{avm:map,at:Date.now()})},
  async removeReader(email){await deleteDoc(doc(db,'readers',String(email).toLowerCase()))},
  async meta(){const d=await getDoc(doc(db,'content','_meta'));return d.exists()?JSON.parse(d.data().files||'{}'):{}},
  async setMeta(files){await setDoc(doc(db,'content','_meta'),{files:JSON.stringify(files),at:Date.now()})},
  async content(path){const id=cid(path);const d=await getDoc(doc(db,'content',id));if(!d.exists())throw new Error('missing '+path);const v=d.data();let s=v.s;
    for(let i=1;i<(v.n||1);i++){const p=await getDoc(doc(db,'content',id+'~'+i));s+=p.data().s}return s},
  async putContent(path,str,h){const id=cid(path);const L=/^[\x00-\x7f]*$/.test(str)?200000:PART;const n=Math.max(1,Math.ceil(str.length/L));
    for(let i=n-1;i>=0;i--){const part=str.slice(i*L,(i+1)*L);await setDoc(doc(db,'content',i?id+'~'+i:id),i?{s:part}:{s:part,n,h:h||''})}},
  async ping(){await setDoc(doc(db,'content','_ping'),{at:Date.now()});return 'ok'},
  who(){return user?{email:user.email,verified:user.emailVerified}:null},
  async deleteAll(){if(!user)return;await deleteDoc(doc(db,'users',user.uid));try{await deleteUser(user)}catch(e){await signOut(auth)}}
};
onAuthStateChanged(auth,u=>{user=u;readyRes();try{localStorage.setItem('patrika.sync',u?'1':'0')}catch(e){}emit();if(u)syncNow()});
addEventListener('online',()=>{if(dirty)syncNow()});
document.addEventListener('visibilitychange',()=>{if(!user)return;if(document.visibilityState==='hidden'&&dirty){clearTimeout(timer);syncNow()}else if(document.visibilityState==='visible')syncNow()});
window.PSync=api;window.dispatchEvent(new Event('psync-ready'));
