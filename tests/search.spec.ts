import { test, expect } from '@playwright/test'

// Expected lists read from the live WordPress search on 2026-12-25.
const LISTS: [string, string[]][] = [
  [
    's=vigil',
    [
      'Southampton Friends Vigil In the News',
      'VIGIL FOR RACIAL JUSTICE',
      'Vigil for Racial Justice',
      '2020 Appeal',
    ],
  ],
  [
    's=',
    ['EQUAT action update', 'EQAT -Earth Quaker Action Team', 'Please Donate…', 'Please join us!'],
  ],
  ['s=&page=5', ['About Us']],
]

for (const [query, titles] of LISTS) {
  test(`search ?${query} lists the same pages as the live site`, async ({ page }) => {
    await page.goto(`/search/?${query}`)
    await expect(page.locator('#genesis-content .entry-title')).toHaveText(titles)
  })
}

test('search says so when nothing matches', async ({ page }) => {
  await page.goto('/search/?s=zzzz')
  await expect(page.locator('#genesis-content')).toHaveText(
    'Sorry, no content matched your criteria.'
  )
})

test('the header search opens and leads to the results', async ({ page }) => {
  await page.goto('/about-us/')
  await page.locator('a.toggle-header-search').first().click()
  await page.locator('#searchform-1').fill('candlelight')
  await page.locator('#searchform-1').press('Enter')
  await expect(page).toHaveURL(/\/search\/\?s=candlelight/)
  await expect(page.locator('.archive-title')).toHaveText('Search Results for: candlelight')
  await expect(page.locator('#genesis-content .entry-title').first()).toBeVisible()
})

test('the footer strip is dark enough to read on a post', async ({ page }) => {
  await page.goto('/equat-action-update/')
  await expect(page.locator('#ffc-standard-footer')).toHaveCSS(
    'background-color',
    'rgb(33, 27, 26)'
  )
})

test('old WordPress short addresses open their page', async ({ page }) => {
  for (const [from, to] of [
    ['/?p=204', '/2020-appeal/'],
    ['/?page_id=9', '/about-us/'],
    ['/?cat=1', '/category/uncategorized/'],
  ]) {
    await page.goto(from)
    await expect(page).toHaveURL(new RegExp(to + '$'))
  }
})
