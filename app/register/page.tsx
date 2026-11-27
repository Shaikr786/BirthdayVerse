import Link from "next/link";
import RegisterForm from "./RegisterForm";

export default function RegisterPage() {
  return <main className="universe min-h-screen px-5 py-8"><div className="mx-auto max-w-5xl"><Link href="/" className="universe-logo">♡ BIRTHDAYVERSE</Link><div className="py-20"><RegisterForm/></div></div></main>;
}
