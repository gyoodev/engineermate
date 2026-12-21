
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
  LogIn,
  Mail,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/firebase';
import { signInWithEmailAndPassword } from 'firebase/auth';
import Link from 'next/link';
import { useTranslation } from '@/hooks/use-translation';

export default function LoginPage() {
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const auth = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const { t, lang, isLoading: isTranslationsLoading } = useTranslation('login');
  const bg = lang === 'bg';

  const formSchema = z.object({
    email: z.string().email({ message: t('emailInvalid') }),
    password: z.string().min(1, { message: t('passwordRequired') }),
  });

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    if(!auth){toast({title:'Sign-in unavailable. Firebase is not configured.',variant:'destructive'});return;}
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, values.email, values.password);
      toast({
        title: t('toast.successTitle'),
        description: t('toast.successDescription'),
      });
      router.push('/');
    } catch (error: any) {
      console.error('Login Error:', error);
      if (error.code === 'auth/invalid-credential' || error.code === 'auth/wrong-password' || error.code === 'auth/user-not-found') {
        toast({
            variant: 'destructive',
            title: t('toast.errorTitle'),
            description: t('toast.invalidCredentials'),
        });
      } else {
        toast({
            variant: 'destructive',
            title: t('toast.errorTitle'),
            description: error.message || t('toast.errorDescription'),
        });
      }
    } finally {
      setLoading(false);
    }
  }

  if (isTranslationsLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4">
        <Loader2 className="animate-spin h-10 w-10" />
      </div>
    );
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#09111b] text-white">
      <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-orange-500/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-20 h-[30rem] w-[30rem] rounded-full bg-cyan-400/10 blur-3xl" />

      <div className="relative mx-auto grid min-h-screen w-full max-w-7xl lg:grid-cols-[1.05fr_0.95fr]">
        <section className="hidden flex-col justify-between px-10 py-10 lg:flex xl:px-16">
          <Link href="/" className="group flex w-fit items-center gap-3">
            <img src="/mark.svg" alt="" className="h-10 w-10 rounded-xl shadow-lg shadow-orange-500/20" />
            <span className="text-lg font-bold tracking-tight">Engineer<span className="text-orange-400">Mate</span></span>
          </Link>

          <div className="max-w-xl">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-orange-400/25 bg-orange-400/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-orange-200">
              <Sparkles className="h-3.5 w-3.5" />
              {bg ? 'Вашето инженерно работно пространство' : 'Your engineering workspace'}
            </div>
            <h1 className="text-5xl font-bold leading-[1.05] tracking-tight xl:text-6xl">
              {bg ? 'Върнете се към по-умната поддръжка.' : 'Get back to smarter maintenance.'}
            </h1>
            <p className="mt-6 max-w-lg text-base leading-7 text-slate-300">
              {bg
                ? 'Калкулатори, диагностика и практически инструменти за решения на терен — на едно място.'
                : 'Calculators, diagnostics and practical field tools for confident engineering decisions — all in one place.'}
            </p>
            <div className="mt-8 grid gap-3 sm:grid-cols-3">
              {[
                bg ? 'Точни калкулации' : 'Precise calculations',
                bg ? 'AI диагностика' : 'AI diagnostics',
                bg ? 'Общност от инженери' : 'Engineer community',
              ].map((item) => (
                <div key={item} className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur">
                  <CheckCircle2 className="mb-3 h-4 w-4 text-orange-400" />
                  <span className="text-xs font-medium leading-5 text-slate-200">{item}</span>
                </div>
              ))}
            </div>
          </div>

          <p className="text-xs text-slate-500">
            © {new Date().getFullYear()} EngineerMate · Built for engineers who keep systems moving.
          </p>
        </section>

        <section className="flex items-center justify-center px-4 py-8 sm:px-8 lg:px-12">
          <Card className="w-full max-w-md border-white/10 bg-white/[0.07] text-white shadow-2xl shadow-black/30 backdrop-blur-xl">
            <CardHeader className="space-y-5 pb-6">
              <div className="flex items-center justify-between lg:hidden">
                <Link href="/" className="flex items-center gap-2">
                  <img src="/mark.svg" alt="" className="h-9 w-9 rounded-lg" />
                  <span className="font-bold">Engineer<span className="text-orange-400">Mate</span></span>
                </Link>
                <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                  Secure
                </span>
              </div>
              <div>
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-500/15 text-orange-300">
                  <LockKeyhole className="h-5 w-5" />
                </div>
                <CardTitle className="text-3xl font-bold tracking-tight">{t('title')}</CardTitle>
                <CardDescription className="mt-2 text-slate-400">{t('description')}</CardDescription>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                {bg ? 'Защитен вход с Firebase Authentication' : 'Protected with Firebase Authentication'}
              </div>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-slate-200">{t('email')}</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                            <Input className="h-12 border-white/10 bg-black/20 pl-10 text-white placeholder:text-slate-600" placeholder="your.email@example.com" {...field} />
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-slate-200">{t('password')}</FormLabel>
                        <div className="relative">
                          <FormControl>
                            <Input className="h-12 border-white/10 bg-black/20 pr-12 text-white placeholder:text-slate-600" type={showPassword ? 'text' : 'password'} placeholder="••••••••" {...field} />
                          </FormControl>
                          <Button type="button" variant="ghost" size="icon" className="absolute right-1 top-1/2 h-9 w-9 -translate-y-1/2 text-slate-400 hover:bg-white/10 hover:text-white" onClick={() => setShowPassword(prev => !prev)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                            {showPassword ? <EyeOff /> : <Eye />}
                          </Button>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button type="submit" className="h-12 w-full rounded-xl bg-orange-500 font-semibold text-white shadow-lg shadow-orange-500/20 hover:bg-orange-400" disabled={loading}>
                    {loading ? <Loader2 className="mr-2 animate-spin" /> : <LogIn className="mr-2 h-4 w-4" />}
                    {t('signIn')}
                    {!loading && <ArrowRight className="ml-auto h-4 w-4" />}
                  </Button>
                </form>
              </Form>
              <div className="mt-7 border-t border-white/10 pt-5 text-center text-sm text-slate-400">
                {t('noAccount')}{' '}
                <Link href="/register" className="font-semibold text-orange-300 transition-colors hover:text-orange-200">
                  {t('signUp')}
                </Link>
              </div>
            </CardContent>
          </Card>
        </section>
      </div>
    </main>
  );
}
