export const metadata = {
  title: '서버 로그 설정',
  description: 'Discord 서버 로그 이벤트 및 채널 설정 대시보드',
  icons: {
    icon: '/icon.png',
    shortcut: '/icon.png',
    apple: '/icon.png'
  }
};

export default function RootLayout({ children }) {
  return (
    <html lang="ko">
      <body style={{ margin: 0, padding: 0 }}>
        {children}
      </body>
    </html>
  );
}
