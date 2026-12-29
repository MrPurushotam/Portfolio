export const metadata = {
  title: { absolute: 'Admin | Purushotam Jeswani' },
  robots: { index: false, follow: false },
  alternates: { canonical: null },
};

export default function AdminLayout({ children }) {
    return (
        <>
            {children}
        </>
    );
}