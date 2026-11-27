import Link from "next/link";
import LoginForm from "./LoginForm";

export default function LoginPage() {
  return <main className="universe min-h-screen px-5 py-8"><div className="mx-auto max-w-5xl"><Link href="/" className="universe-logo">♡ BIRTHDAYVERSE</Link><div className="py-20"><LoginForm/></div></div></main>;
}
