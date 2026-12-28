"use client";
import Link from "next/link";
import { motion, MotionConfig } from "framer-motion";
import type { ReactNode } from "react";
import { ArrowUpRight, RefreshCw } from "lucide-react";
import "./studio.css";

export function Studio({children, className = ""}: {children: ReactNode; className?: string}) {
  return <MotionConfig reducedMotion="user"><div className={`cs-studio ${className}`}>{children}</div></MotionConfig>;
}
export function Reveal({children, className = "", delay = 0}: {children: ReactNode; className?: string; delay?: number}) {
  return <motion.div className={className} initial={{opacity:0,y:24}} animate={{opacity:1,y:0}} transition={{duration:.65,delay,ease:[.22,1,.36,1]}}>{children}</motion.div>;
}
export function StudioHero({eyebrow,title,description,children}: {eyebrow:string;title:string;description:string;children?:ReactNode}) {
  return <Reveal className="cs-hero"><div className="cs-orbit" aria-hidden="true"/><div className="cs-hero-copy"><span className="cs-eyebrow"><span className="cs-signal"/>{eyebrow}</span><h1>{title}</h1><p>{description}</p>{children && <div className="cs-actions">{children}</div>}</div></Reveal>;
}
export function Metric({label,value,icon,detail,delay=0}: {label:string;value:ReactNode;icon:ReactNode;detail?:string;delay?:number}) {
  return <Reveal className="cs-metric cs-panel" delay={delay}><div className="cs-metric-top"><span>{label}</span><span className="cs-icon">{icon}</span></div><strong>{value}</strong>{detail && <small>{detail}</small>}</Reveal>;
}
export function Panel({title,description,href,children,delay=0}: {title:string;description?:string;href?:string;children:ReactNode;delay?:number}) {
  return <Reveal className="cs-panel cs-content" delay={delay}><header className="cs-panel-head"><div><h2>{title}</h2>{description && <p>{description}</p>}</div>{href && <Link className="cs-text-link" href={href}>View all <ArrowUpRight size={14}/></Link>}</header>{children}</Reveal>;
}
export function Empty({message}: {message:string}) {return <p className="cs-empty">{message}</p>;}
export function Retry({message,onRetry}: {message:string;onRetry:()=>void}) {return <div className="cs-alert" role="alert"><span>{message}</span><button className="cs-button cs-secondary" onClick={onRetry}><RefreshCw size={15}/>Retry</button></div>;}
export const money = (n: number) => new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:2}).format(n);
