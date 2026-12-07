import './globals.css';

export const metadata = {
  title: 'Afterglow 대시보드',
  description: 'Discord 서버 로그 이벤트 및 채널 설정 대시보드',
  icons: {
    icon: '/icon.png'
  }
};

export default function RootLayout({ children }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
