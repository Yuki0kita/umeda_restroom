import { type FormEvent, useMemo, useState } from 'react'
import {
  Base,
  Button,
  Center,
  Checkbox,
  Cluster,
  FaAngleDownIcon,
  FilterDropdown,
  FormControl,
  MultiCombobox,
  PageHeading,
  ResponseMessage,
  SearchInput,
  Stack,
  StatusLabel,
  Text,
} from 'smarthr-ui'
import { PRIORITY_CATEGORIES, SPOTS, TAGS, type Spot, type Tag, spotDetailUrl } from './data'

// よくあるリスト: 後続コンテンツがないページは20件程度だが、モバイル想定のため5件+「さらに表示」
const PAGE_SIZE = 5
const MAX_RATING = 5
const VENUE_ONLY_TAG: Tag = '施設利用者向け'
const NIGHT_CAUTION_TAG: Tag = '夜間注意'

// 梅田駅周辺を中心にしたOpenStreetMap埋め込み
const MAP_EMBED_URL =
  'https://www.openstreetmap.org/export/embed.html?bbox=135.4890,34.6960,135.5080,34.7090&layer=mapnik&marker=34.7025,135.4983'

type TagItem = { label: Tag; value: Tag }
const TAG_ITEMS: TagItem[] = TAGS.map((tag) => ({ label: tag, value: tag }))

// 一般利用しやすい駅・百貨店・商業施設を優先し、同順位は評価が高い順に並べる
const sortSpots = (spots: Spot[]): Spot[] =>
  [...spots].sort((a, b) => {
    const priorityDiff =
      Number(!PRIORITY_CATEGORIES.includes(a.category)) -
      Number(!PRIORITY_CATEGORIES.includes(b.category))
    if (priorityDiff !== 0) return priorityDiff
    if (a.rating !== b.rating) return b.rating - a.rating
    return a.id.localeCompare(b.id)
  })

const ratingText = (rating: number): string =>
  '★'.repeat(rating) + '☆'.repeat(MAX_RATING - rating)

type FilterState = {
  tags: Tag[]
  excludeVenueOnly: boolean
}

const EMPTY_FILTER: FilterState = { tags: [], excludeVenueOnly: false }

export const App = () => {
  const [keywordInput, setKeywordInput] = useState('')
  const [appliedKeyword, setAppliedKeyword] = useState('')
  const [pendingFilter, setPendingFilter] = useState<FilterState>(EMPTY_FILTER)
  const [appliedFilter, setAppliedFilter] = useState<FilterState>(EMPTY_FILTER)
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)

  const filteredSpots = useMemo(
    () =>
      sortSpots(
        SPOTS.filter((spot) => {
          const matchesKeyword = [spot.name, spot.review, spot.note, spot.category].some((text) =>
            text.includes(appliedKeyword),
          )
          const matchesTags = appliedFilter.tags.every((tag) => spot.tags.includes(tag))
          const matchesVenueRule =
            !appliedFilter.excludeVenueOnly || !spot.tags.includes(VENUE_ONLY_TAG)
          return matchesKeyword && matchesTags && matchesVenueRule
        }),
      ),
    [appliedKeyword, appliedFilter],
  )
  const visibleSpots = filteredSpots.slice(0, visibleCount)

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setAppliedKeyword(keywordInput.trim())
    setVisibleCount(PAGE_SIZE)
  }

  const selectedTagItems = pendingFilter.tags.map((tag) => ({ label: tag, value: tag }))
  const isFiltered = appliedFilter.tags.length > 0 || appliedFilter.excludeVenueOnly

  return (
    <main className="app-container">
      <Stack gap={1.5}>
        <Stack gap={0.5}>
          <PageHeading autoPageTitle={false}>梅田パウダールームマップ</PageHeading>
          <ResponseMessage status="info">
            掲載内容は口コミ投稿の要約です。設備・利用可否は現地の案内を確認してください。
          </ResponseMessage>
        </Stack>

        <Base padding={1}>
          <iframe
            src={MAP_EMBED_URL}
            title="梅田周辺の地図"
            className="area-map"
            loading="lazy"
          />
        </Base>

        <Base padding={1}>
          <Stack gap={1}>
            <Cluster gap={0.5} align="center">
              <form onSubmit={handleSearchSubmit}>
                <SearchInput
                  name="keyword"
                  tooltipMessage="施設名・カテゴリ・口コミ内容で検索できます"
                  width="16em"
                  value={keywordInput}
                  onChange={(e) => setKeywordInput(e.target.value)}
                />
              </form>
              <FilterDropdown
                filtered={isFiltered}
                onApply={() => {
                  setAppliedFilter(pendingFilter)
                  setVisibleCount(PAGE_SIZE)
                }}
                onCancel={() => setPendingFilter(appliedFilter)}
                onReset={() => setPendingFilter(EMPTY_FILTER)}
              >
                <Stack gap={1} className="filter-panel">
                  <FormControl label="タグ">
                    <MultiCombobox
                      name="tags"
                      width="100%"
                      items={TAG_ITEMS}
                      selectedItems={selectedTagItems}
                      onSelect={(item) =>
                        setPendingFilter((f) => ({ ...f, tags: [...f.tags, item.value as Tag] }))
                      }
                      onDelete={(item) =>
                        setPendingFilter((f) => ({
                          ...f,
                          tags: f.tags.filter((tag) => tag !== item.value),
                        }))
                      }
                    />
                  </FormControl>
                  <Checkbox
                    name="excludeVenueOnly"
                    checked={pendingFilter.excludeVenueOnly}
                    onChange={() =>
                      setPendingFilter((f) => ({ ...f, excludeVenueOnly: !f.excludeVenueOnly }))
                    }
                  >
                    施設利用者向けの場所を除く
                  </Checkbox>
                </Stack>
              </FilterDropdown>
            </Cluster>

            {visibleSpots.length === 0 ? (
              <Center>
                <div className="empty-message">
                  <Text whiteSpace="pre-line">
                    {'該当するトイレ・パウダールームはありません。\n別の条件を試してください。'}
                  </Text>
                </div>
              </Center>
            ) : (
              <ul className="spot-list">
                {visibleSpots.map((spot) => (
                  <li key={spot.id}>
                    <a
                      href={spotDetailUrl(spot)}
                      target="_blank"
                      rel="noreferrer"
                      className="spot-link"
                    >
                      <Stack gap={0.25}>
                        <Cluster gap={0.5} align="center">
                          <Text size="M" leading="NORMAL">
                            {spot.name}
                          </Text>
                          <Text size="S" color="TEXT_GREY" aria-label={`評価 ${spot.rating}／${MAX_RATING}`}>
                            {ratingText(spot.rating)}
                          </Text>
                          <StatusLabel type="grey">{spot.category}</StatusLabel>
                          {spot.tags.includes(NIGHT_CAUTION_TAG) && (
                            <StatusLabel type="warning">夜間注意</StatusLabel>
                          )}
                          {spot.tags.includes(VENUE_ONLY_TAG) && (
                            <StatusLabel type="blue">施設利用者向け</StatusLabel>
                          )}
                        </Cluster>
                        <Text size="S" leading="TIGHT" color="TEXT_GREY">
                          口コミ：{spot.review}
                        </Text>
                        <Text size="S" leading="TIGHT" color="TEXT_GREY">
                          メモ：{spot.note}
                          {spot.tags.length > 0 && `（タグ：${spot.tags.join('・')}）`}
                        </Text>
                      </Stack>
                    </a>
                  </li>
                ))}
              </ul>
            )}

            {filteredSpots.length > visibleCount && (
              <Button
                variant="tertiary"
                wide
                prefix={<FaAngleDownIcon />}
                onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
              >
                さらに表示
              </Button>
            )}
          </Stack>
        </Base>
      </Stack>
    </main>
  )
}
