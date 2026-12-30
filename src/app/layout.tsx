import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { cookies } from "next/headers";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { parseTheme, THEME_COOKIE_NAME } from "@/lib/theme";
import "./globals.css";
import { InstallPrompt } from "@/components/pwa/install-prompt";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "TaskFlow",
    template: "%s | TaskFlow",
  },
  description:
    "Plan clearly. Do more. Manage lists, tasks, and productivity analytics.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const initialTheme = parseTheme(cookieStore.get(THEME_COOKIE_NAME)?.value);

  return (
    <html
      lang="en"
      className={
        initialTheme === "dark" ? `${inter.variable} dark` : inter.variable
      }
      data-theme={initialTheme}
    >
      <body className="min-h-screen bg-background text-foreground antialiased">
        <ThemeProvider initialTheme={initialTheme}>{children}</ThemeProvider>
        <InstallPrompt />
      </body>
    </html>
  );
}