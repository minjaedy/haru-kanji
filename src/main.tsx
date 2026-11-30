import React from 'react';
import {createRoot} from 'react-dom/client';
import StudyApp from './study-app';
import './style.css';
import './refinement.css';
import './motion.css';
import './random-test.css';
createRoot(document.getElementById('root')!).render(<StudyApp/>);
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register(import.meta.env.BASE_URL+'sw.js',{scope:import.meta.env.BASE_URL}).catch(()=>{}));
