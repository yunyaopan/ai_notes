import { Navigation } from "@/components/navigation";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { TonalAnalyzer } from "@/components/painting/tonal-analyzer";

export default function PaintingTonalAnalyzerPage() {
  return (
    <main className="min-h-screen flex flex-col items-center overflow-x-hidden">
      <Navigation />
      <div className="flex-1 w-full flex justify-center p-4 sm:p-8">
        <TonalAnalyzer />
      </div>
      <footer className="w-full flex items-center justify-center border-t mx-auto text-center text-xs gap-8 py-8 sm:py-12">
        <ThemeSwitcher />
      </footer>
    </main>
  );
}
