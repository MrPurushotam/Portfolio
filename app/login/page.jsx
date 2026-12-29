import LoginPage from '@/components/login'
import React from 'react'

export const metadata = {
  title: { absolute: 'Sign in | Purushotam Jeswani' },
  robots: { index: false, follow: false },
  alternates: { canonical: null },
};

const Page = () => {
  return (
    <LoginPage />
  )
}

export default Page
