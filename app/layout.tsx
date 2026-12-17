import "./globals.css";
export const metadata = { title: "종목 전망", description: "실제 시세·재무를 보수·중립·공격 모드로 보는 참고 화면" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="ko"><body>{children}</body></html>);
}
