import Link from 'next/link';
import {Button} from "@/components/Button";

export default function NotFound() {
  return (
    <div className = "flex flex-col items-center justify-center gap-y-4 h-screen">
      <h2 className="text-accent">404 - Page Not Found</h2>
      <p>Could not find the requested resource.</p>
      <Link
        href="/"
        className="rounded-xl px-12 py-2 font-semibold transition-all hover:brightness-90 bg-button-primary text-white"
      >
        Return Home
      </Link>
    </div>
  );
}
