import { Link } from "react-router-dom";
import { Code, Database, Server, Sparkles, ShieldCheck, Globe, ArrowLeft } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";

export const stack = [
  {icon:Code,title:"Frontend",tools:"JavaScript (ES modules), JSX, HTML5, CSS3",detail:"React, Tailwind CSS, Vite, React Router"},
  {icon:Server,title:"Backend",tools:"Node.js, Express.js",detail:"REST API and serverless-http"},
  {icon:Database,title:"Database",tools:"MongoDB, Mongoose",detail:"Accounts, habits and completion history"},
  {icon:Sparkles,title:"AI integration",tools:"Google Gemini API",detail:"Optional habit suggestions, weekly reports and coaching"},
  {icon:ShieldCheck,title:"Authentication",tools:"JWT, bcryptjs",detail:"Token-based sign-in and password hashing"},
  {icon:Globe,title:"Deployment & visualization",tools:"Netlify Functions, Recharts",detail:"Local development with Vite and Express"},
];
export default function About() {
  const {user}=useAuth();
  return <div className="max-w-5xl mx-auto px-5 py-10 space-y-6">
    <Link className="btn-secondary" to={user?"/dashboard":"/"}><ArrowLeft size={16}/> Back {user?"to dashboard":"home"}</Link>
    <section className="card p-6 sm:p-8"><p className="text-sm text-muted">About the project</p><h1 className="page-heading mt-1">AI Habit Tracker</h1><p className="text-lg font-semibold mt-3">Developed by Akshay</p><p className="text-soft max-w-2xl mt-3 leading-relaxed">A full-stack MERN application to help people build consistent routines, track progress and get optional AI coaching based on their habit data.</p></section>
    <section><h2 className="section-title mb-4">Languages, frameworks &amp; technologies</h2><div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{stack.map(({icon:Icon,title,tools,detail})=><article key={title} className="card p-5"><span className="w-10 h-10 rounded-xl bg-brand-100 dark:bg-brand-800 text-brand-700 dark:text-brand-100 grid place-items-center mb-3"><Icon size={20}/></span><h3 className="font-semibold text-sm text-muted">{title}</h3><p className="font-semibold mt-1">{tools}</p><p className="text-sm text-muted mt-2">{detail}</p></article>)}</div></section>
  </div>;
}
