// Firebase SDK paketi: oyunla birlikte değil, ayrı dosya (kpfb.js) olarak yüklenir; yalnız çevrimiçi özellikler açılınca indirilir.
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, collection, query, limit, onSnapshot, doc, setDoc, getDoc, deleteDoc } from 'firebase/firestore';
import { getDatabase, ref, onValue, set, remove, onDisconnect, push, serverTimestamp } from 'firebase/database';

window.KPFB = {
  initializeApp, getAuth, signInAnonymously, onAuthStateChanged,
  getFirestore, collection, query, limit, onSnapshot, doc, setDoc, getDoc, deleteDoc,
  getDatabase, ref, onValue, set, remove, onDisconnect, push, serverTimestamp,
};
