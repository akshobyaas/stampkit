import { AuthClient } from "@/components/AuthClient";
import { Navbar } from "@/components/Navbar";

export default function LoginPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-ink">
      <Navbar />
      <main
        id="main-content"
        className="flex flex-1 items-center justify-center bg-paper-grid px-4 py-12"
      >
        <AuthClient />
      </main>
    </div>
  );
}
