'use client'
import { useRouter } from 'next/navigation'
import { ReactElement, useMemo, useState } from 'react'
import SearchIcon from '@/assets/icons/search.svg'
import ContextBar from '@/components/common/ContextBar'
import EmptyState from '@/components/common/EmptyState'
import ErrorView from '@/components/common/Error'
import Layout from '@/components/common/Layout'
import Spacer from '@/components/common/Spacer'
import ToggleChip from '@/components/common/ToggleChip'
import Input from '@/components/common/input'
import FacilityListItem from '@/components/features/facility/FacilityListItem'
import PopularSection from '@/components/features/facility/PopularSection'
import { useGeolocation } from '@/hooks/useGeolocation'
import {
  useAdvancedFacilitySearch,
  useFacilitiesInRadius,
  useFacilitySearch,
  usePopularFacilities,
} from '@/queries/facility'
import {
  FACILITY_TYPE_LABEL,
  FacilityAdvancedSearchBody,
  FacilityType,
  PostFacilitiesSearchBody,
} from '@/types/apis/facility'

const PAGE_SIZE = 20
const RADIUS_KM = 3

interface FacilityEmptyStateProps {
  hasKeyword: boolean
  hasFilter: boolean
  nearbyMode: boolean
  geoError: string | null
  onReset: () => void
  onFindNearby: () => void
  onRetryLocation: () => void
}

/**
 * 결과가 0건인 이유에 맞는 문구를 낸다.
 * 걸린 조건이 없는데도 "검색어를 줄이거나 필터를 해제하라" 고 하면 할 수 있는 일이 없는 안내가 된다.
 */
const FacilityEmptyState = ({
  hasKeyword,
  hasFilter,
  nearbyMode,
  geoError,
  onReset,
  onFindNearby,
  onRetryLocation,
}: FacilityEmptyStateProps): ReactElement => {
  // 위치를 못 받았다면 목록이 비어 있는 게 아니라 기준 자체가 없는 것이다.
  if (nearbyMode && geoError) {
    return (
      <EmptyState
        title="현재 위치를 확인하지 못했어요"
        description={`${geoError}\n허용한 뒤 다시 시도하거나, 이름·지역으로 검색해보세요.`}
        actionLabel="다시 시도"
        onAction={onRetryLocation}
      />
    )
  }

  if (!nearbyMode && !hasKeyword && !hasFilter) {
    return (
      <EmptyState
        title="아직 보여드릴 시설이 없어요"
        description={'내 주변 시설을 찾거나\n이름·지역으로 검색해보세요.'}
        actionLabel="내 주변 시설 찾기"
        onAction={onFindNearby}
      />
    )
  }

  const description = nearbyMode
    ? `반경 ${RADIUS_KM}km 안에 조건에 맞는 시설이 없어요.\n검색어나 유형을 바꾸거나 내 주변을 꺼보세요.`
    : hasKeyword && hasFilter
      ? '검색어를 바꾸거나 필터를 해제해보세요.'
      : hasKeyword
        ? '다른 검색어로 찾아보세요.'
        : '선택한 필터를 해제해보세요.'

  return (
    <EmptyState
      title="조건에 맞는 시설이 없어요"
      description={description}
      actionLabel="조건 초기화"
      onAction={onReset}
    />
  )
}

const FacilityPage = (): ReactElement => {
  const router = useRouter()
  const { data: popular = [] } = usePopularFacilities()
  const [inputValue, setInputValue] = useState('')
  const [keyword, setKeyword] = useState('')
  const [selectedType, setSelectedType] = useState<FacilityType | null>(null)
  const [onlyAvailable, setOnlyAvailable] = useState(false)
  const [onlySubsidy, setOnlySubsidy] = useState(false)
  const [nearbyMode, setNearbyMode] = useState(false)
  const { coords, isLocating, error: geoError, request: requestLocation } = useGeolocation()

  // 검색 조건이 바뀔 때만 새 쿼리가 되도록 메모한다.
  const searchBody = useMemo<PostFacilitiesSearchBody>(
    () => ({
      keyword: keyword || undefined,
      facilityType: selectedType ?? undefined,
      page: 0,
      size: PAGE_SIZE,
      sortBy: 'rating',
      sortDirection: 'DESC',
    }),
    [keyword, selectedType],
  )

  /**
   * 조건 검색은 별도 엔드포인트를 쓴다.
   * 키워드 검색이 이름·지역으로 좁히는 것과 달리 정원 여유·보육료 같은 조건으로 거른다.
   */
  const advancedBody = useMemo<FacilityAdvancedSearchBody>(
    () => ({
      facilityType: selectedType ?? undefined,
      subsidyAvailable: onlySubsidy || undefined,
      minAvailableSpots: onlyAvailable ? 1 : undefined,
    }),
    [selectedType, onlySubsidy, onlyAvailable],
  )

  const isAdvanced = onlySubsidy || onlyAvailable

  const {
    data: searchResult,
    isLoading: isSearchLoading,
    isError: isSearchError,
    refetch: refetchSearch,
  } = useFacilitySearch(searchBody, !isAdvanced)

  const {
    data: advancedResult = [],
    isLoading: isAdvancedLoading,
    isError: isAdvancedError,
    refetch: refetchAdvanced,
  } = useAdvancedFacilitySearch(advancedBody, isAdvanced)

  // 반경 검색은 키워드·유형을 받지 않아 같은 방식으로 클라이언트에서 거른다.
  const {
    data: radiusResult = [],
    isLoading: isRadiusLoading,
    isError: isRadiusError,
    refetch: refetchRadius,
  } = useFacilitiesInRadius(
    nearbyMode && coords
      ? { latitude: coords.lat, longitude: coords.lng, radius: RADIUS_KM }
      : null,
  )
  const nearbyFacilities = radiusResult.filter(
    (facility) =>
      (!selectedType || facility.facilityType === selectedType) &&
      (!keyword ||
        facility.name.toLowerCase().includes(keyword.toLowerCase()) ||
        (facility.address ?? '').toLowerCase().includes(keyword.toLowerCase())),
  )

  // 조건 검색은 키워드를 받지 않아 이름 필터는 클라이언트에서 마저 적용한다.
  const facilities = nearbyMode
    ? nearbyFacilities
    : isAdvanced
      ? advancedResult.filter(
          (facility) =>
            !keyword ||
            facility.name.toLowerCase().includes(keyword.toLowerCase()) ||
            (facility.address ?? '').toLowerCase().includes(keyword.toLowerCase()),
        )
      : (searchResult?.facilities ?? [])

  // 위치를 받는 중이거나 받은 좌표로 조회하는 중이면 아직 비어 있다고 말할 수 없다.
  const isNearbyBusy = nearbyMode && !geoError && (isLocating || (!!coords && isRadiusLoading))
  const isLoading = nearbyMode ? isNearbyBusy : isAdvanced ? isAdvancedLoading : isSearchLoading
  const isError = nearbyMode ? isRadiusError : isAdvanced ? isAdvancedError : isSearchError
  const refetch = nearbyMode ? refetchRadius : isAdvanced ? refetchAdvanced : refetchSearch
  const totalCount =
    nearbyMode || isAdvanced ? facilities.length : (searchResult?.totalCount ?? facilities.length)

  const hasFilter = selectedType !== null || onlyAvailable || onlySubsidy

  // 반경 검색은 정원·보조금 조건을 받지 않으므로 둘은 함께 쓰지 않는다. 조용히 무시하지 않고 서로 끈다.
  const handleNearbyToggle = (pressed: boolean) => {
    setNearbyMode(pressed)
    if (pressed) {
      setOnlyAvailable(false)
      setOnlySubsidy(false)
      if (!coords) requestLocation()
    }
  }

  const handleConditionToggle = (setter: (value: boolean) => void) => (pressed: boolean) => {
    if (pressed) setNearbyMode(false)
    setter(pressed)
  }

  const handleResetConditions = () => {
    setNearbyMode(false)
    setInputValue('')
    setKeyword('')
    setSelectedType(null)
    setOnlyAvailable(false)
    setOnlySubsidy(false)
  }

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setKeyword(inputValue.trim())
  }

  return (
    <Layout hasTopNav={false} contentClassName="px-4.5 pb-5">
      <ContextBar title="어린이집" />
      <PopularSection
        title="많이 찾는 시설"
        items={popular.map((item) => ({
          id: item.id,
          name: item.name,
          subtitle: item.address,
        }))}
        onSelect={(id) => router.push(`/facility/${id}`)}
      />

      <form onSubmit={handleSubmit}>
        <Input
          value={inputValue}
          placeholder="어린이집·유치원 이름이나 지역을 검색하세요"
          onChange={setInputValue}
          rightIcon={
            <button type="submit" aria-label="시설 검색">
              <SearchIcon className="size-6 cursor-pointer fill-gray-400" />
            </button>
          }
        />
      </form>

      <Spacer className="h-4 shrink-0" />

      <div className="scrollbar-hide flex gap-2.5 overflow-x-auto [&>*]:shrink-0">
        {(Object.keys(FACILITY_TYPE_LABEL) as FacilityType[]).map((type) => (
          <ToggleChip
            key={type}
            pressed={selectedType === type}
            onPressedChange={(pressed) => setSelectedType(pressed ? type : null)}
          >
            {FACILITY_TYPE_LABEL[type]}
          </ToggleChip>
        ))}
      </div>

      <Spacer className="h-3 shrink-0" />

      {/* 조건 필터. 켜면 조건 검색 엔드포인트로 전환된다 */}
      <div className="scrollbar-hide flex gap-2.5 overflow-x-auto [&>*]:shrink-0">
        <ToggleChip pressed={nearbyMode} onPressedChange={handleNearbyToggle}>
          {`내 주변 ${RADIUS_KM}km`}
        </ToggleChip>
        <ToggleChip
          pressed={onlyAvailable}
          onPressedChange={handleConditionToggle(setOnlyAvailable)}
        >
          정원 여유
        </ToggleChip>
        <ToggleChip pressed={onlySubsidy} onPressedChange={handleConditionToggle(setOnlySubsidy)}>
          보조금 지원
        </ToggleChip>
      </div>

      <Spacer className="h-5 shrink-0" />

      {isLoading ? (
        <ul className="flex flex-col gap-3">
          {[0, 1, 2, 3].map((i) => (
            <li key={i} className="h-28 animate-pulse rounded-lg bg-gray-200" />
          ))}
        </ul>
      ) : isError ? (
        <ErrorView content="시설 정보를 불러오지 못했어요." onRetry={() => refetch()} />
      ) : !facilities.length ? (
        <FacilityEmptyState
          hasKeyword={Boolean(keyword)}
          hasFilter={hasFilter}
          nearbyMode={nearbyMode}
          geoError={geoError}
          onReset={handleResetConditions}
          onFindNearby={() => handleNearbyToggle(true)}
          onRetryLocation={requestLocation}
        />
      ) : (
        <>
          <p className="text-b2-regular pb-3 text-gray-600">{`총 ${totalCount}곳`}</p>
          <ul className="flex flex-col gap-3">
            {facilities.map((facility) => (
              <li key={facility.id}>
                <FacilityListItem
                  facility={facility}
                  onClick={() => router.push(`/facility/${facility.id}`)}
                />
              </li>
            ))}
          </ul>
        </>
      )}
    </Layout>
  )
}

export default FacilityPage
