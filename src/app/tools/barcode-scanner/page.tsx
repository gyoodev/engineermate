'use client';
import { useUiText } from '@/hooks/use-translation';
import {useState} from 'react';
import {BarcodeScanner} from '@/components/barcode-scanner';
import {useUser,useCollection,useFirestore,useMemoFirebase} from '@/firebase';
import {collection} from 'firebase/firestore';
import Link from 'next/link';

function Lookup(){
  const ui = useUiText();
  const [code,setCode]=useState('');
  const db=useFirestore(),{user}=useUser();
  const assets=useCollection(useMemoFirebase(()=>user?collection(db,'users',user.uid,'equipment'):null,[db,user]));
  const parts=useCollection(useMemoFirebase(()=>user?collection(db,'users',user.uid,'parts'):null,[db,user]));
  const match=[...(assets.data||[]),...(parts.data||[])].find(a=>a.serialNumber===code||`EM:${a.id}`===code||a.sku===code);
  return <><BarcodeScanner onScan={setCode}/>
    {code&&<div className="p-5 rounded-xl border break-all"><strong>{code}</strong>
      <p>{match?[match.name,match.manufacturer,match.model,match.location].filter(Boolean).join(' · '):ui("No match in your register.")}</p>
      <Link className="text-primary underline" href={match&&!match.sku?`/operations#${encodeURIComponent(match.id)}`:'/operations'}>{ui("Maintenance & inventory →")}</Link></div>}</>;
}
export default function Page(){
  const ui = useUiText();
  return <main className="max-w-xl mx-auto p-6 space-y-4"><h1 className="text-2xl font-bold">{ui("Barcode scanner")}</h1>
    <p>{ui("QR · EAN-13 · Code 128 · Data Matrix")}</p><Lookup/></main>
}
