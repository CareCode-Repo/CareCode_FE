'use client'
import { useRouter } from 'next/navigation'
import { JSX } from 'react'
import ArrowLeftIcon from '@/assets/icons/arrow_left.svg'

const BackButton = (): JSX.Element => {
  const router = useRouter()
  return (
    <button
      type="button"
      aria-label="뒤로 가기"
      // 아이콘은 24px 로 두고 누르는 영역만 44px 로 넓힌다(WCAG 2.5.5).
      className="inline-flex min-h-11 min-w-11 items-center justify-center"
      onClick={() => router.back()}
    >
      <ArrowLeftIcon className="size-6 fill-black" aria-hidden />
    </button>
  )
}

export default BackButton
