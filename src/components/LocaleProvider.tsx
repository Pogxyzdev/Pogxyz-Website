'use client';
import {createContext,useContext,type ReactNode} from 'react';
import type {Locale} from '@/lib/i18n';
const WebLocale=createContext<Locale>('en');
export function LocaleProvider({lang,children}:{lang:Locale;children:ReactNode}){return <WebLocale.Provider value={lang}>{children}</WebLocale.Provider>;}
export const useWebLocale=()=>useContext(WebLocale);
