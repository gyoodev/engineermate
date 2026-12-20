'use client';
import {useState} from 'react';
import {BarcodeScanner} from '@/components/barcode-scanner';
import {PremiumFeatureGuard} from '@/components/premium-feature-guard';
import {useUser,useCollection,useFirestore,useMemoFirebase} from '@/firebase';
import {collection} from 'firebase/firestore';
import Link from 'next/link';

function Lookup(){
  const [code,setCode]=useState('');
  const db=useFirestore(),{user}=useUser();
  const assets=useCollection(useMemoFirebase(()=>user?collection(db,'users',user.uid,'equipment'):null,[db,user]));
  const parts=useCollection(useMemoFirebase(()=>user?collection(db,'users',user.uid,'parts'):null,[db,user]));
  const match=[...(assets.data||[]),...(parts.data||[])].find(a=>a.serialNumber===code||`EM:${a.id}`===code||a.sku===code);
  return <><BarcodeScanner onScan={setCode}/>
    {code&&<div className="p-5 rounded-xl border break-all"><strong>{code}</strong>
      <p>{match?[match.name,match.manufacturer,match.model,match.location].filter(Boolean).join(' · '):'No match in your register.'}</p>
      <Link className="text-primary underline" href={match&&!match.sku?`/operations#${encodeURIComponent(match.id)}`:'/operations'}>Maintenance & inventory →</Link></div>}</>;
}
export default function Page(){
  return <main className="max-w-xl mx-auto p-6 space-y-4"><h1 className="text-2xl font-bold">Barcode scanner</h1>
    <p>QR · EAN-13 · Code 128 · Data Matrix</p><PremiumFeatureGuard><Lookup/></PremiumFeatureGuard></main>
}
