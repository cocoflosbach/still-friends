import type { Metadata } from 'next';
import './globals.css';
export const metadata:Metadata={title:'Still Friends? — A little care. A little chaos.',description:'For wonderful people with questionable follow-through.',manifest:'/manifest.webmanifest',icons:{icon:'/favicon.svg',apple:'/icon-192.png'},appleWebApp:{capable:true,title:'Still Friends?',statusBarStyle:'default'}};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}
