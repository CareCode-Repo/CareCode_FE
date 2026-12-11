'use client'
import clsx from 'clsx'
import Link from 'next/link'
import { ReactElement } from 'react'

import Chip from '@/components/common/Chip'
import DescriptionItem from '@/components/common/DescriptionItem'
import Spacer from '@/components/common/Spacer'
import Tag from '@/components/common/Tag'
import { PolicyCardProps, getChipColor } from '@/types/policy'

const PolicyCard = ({
  id,
  type,
  tags,
  title,
  description,
  region,
  targetAge,
  applicationPeriod,
  dday,
  className,
}: PolicyCardProps): ReactElement => {
  return (
    // role="button" 인 div 는 Tab 으로 닿지도 Enter 로 눌리지도 않았다. 이동이 목적이므로 링크로 낸다.
    // 새 탭 열기·미리 받아두기도 함께 얻는다.
    <Link
      href={`/policy/${id}`}
      className={clsx(
        'flex flex-col rounded-lg bg-gray-100 pt-3.5 pr-3.5 pb-[1.125rem] pl-3.5 transition-colors hover:bg-gray-200',
        'focus-visible:ring-2 focus-visible:ring-green-900 focus-visible:outline-none',
        className,
      )}
    >
      <div className="flex items-center gap-2.5">
        <Chip color={getChipColor(type)}>{(dday && `D-${dday}`) || type}</Chip>
        {tags.map((tag) => (
          <Tag key={tag} tag={tag} />
        ))}
      </div>
      <Spacer className="h-2.5" />
      <h3 className="text-b1-medium text-black">{title}</h3>
      <p className="text-c1-regular truncate text-gray-700">{description}</p>
      <Spacer className="h-3.5" />
      <dl className="flex flex-col gap-0.5">
        <DescriptionItem title="지역" content={region} />
        <DescriptionItem title="연령" content={targetAge} />
        <DescriptionItem title="신청기간" content={applicationPeriod} />
      </dl>
    </Link>
  )
}

export default PolicyCard
