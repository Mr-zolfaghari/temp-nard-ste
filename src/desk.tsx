import { StrictMode } from 'react'
import {createRoot} from 'react-dom/client'
import './index.css'
import './App.css'
import './components/Shop.css'
import './components/EditorDesk.css'
import Studio from './components/Studio'
import {config} from './lib/workshop'
const privatePath=config?.privatePath || '/mymodiriat.php'
const node=document.getElementById('nd-private-root')
if(node&&location.pathname===privatePath){
 if(new URLSearchParams(location.hash.slice(1)).has('google_auth_popup'))void import('./lib/storeAuth').then(m=>m.finishGoogle())
 createRoot(node).render(<StrictMode><Studio exit={()=>location.assign(config?.homeUrl||'/')}/></StrictMode>)
}else if(node){node.textContent='این صفحه در دسترس نیست.'}
