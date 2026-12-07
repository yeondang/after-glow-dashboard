export const metadata = {
  title: '서버 로그 대시보드',
  description: 'Discord 서버 로그 설정 대시보드'
};

export default function RootLayout({ children }) {
  return (
    <html lang="ko">
      <body style={{ margin: 0, background: '#18191c', color: '#f2f3f5' }}>
        {children}
      </body>
    </html>
  );
}
