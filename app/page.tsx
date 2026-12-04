import { brightside } from "@/sites/brightside";

export default function Home() {
  return (
    <main className="mx-auto max-w-4xl px-6 py-20">
      <script src="/widget.js" data-site={brightside.id} async />
    </main>
  );
}
