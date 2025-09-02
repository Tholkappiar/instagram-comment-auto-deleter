/**
 * Instagram Comment Auto-Deletion Script
 * Includes retry logic + delay after delete
 */

(async function () {
  const DELETION_BATCH_SIZE = 10
  const DELAY_BETWEEN_ACTIONS_MS = 1500
  const DELAY_BETWEEN_CLICKS_MS = 300
  const DELAY_AFTER_SELECT_CLICK_MS = 6000
  const DELAY_AFTER_DELETE_MS = 8000 // wait for UI to reload
  const SELECT_RETRY_LIMIT = 5
  const SELECT_RETRY_DELAY = 2000

  const delay = (ms) => new Promise((res) => setTimeout(res, ms))

  const clickElement = async (el, label) => {
    if (!el) throw new Error(`❌ Could not find: ${label}`)
    el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    el.click()
    console.log(`✅ Clicked ${label}`)
  }

  const waitForElement = async (selector, label, timeout = 30000) => {
    const start = Date.now()
    while (Date.now() - start < timeout) {
      const el = document.querySelector(selector)
      if (el) return el
      await delay(100)
    }
    throw new Error(`❌ Timeout: ${label} not found after ${timeout}ms`)
  }

  const getCheckboxes = () => {
    return [...document.querySelectorAll('div[data-bloks-name="ig.components.Icon"].wbloks_1')]
  }

  const getSelectButton = () => {
    return [...document.querySelectorAll('span[data-bloks-name="bk.components.Text"]')]
      .find(el => el.textContent.trim() === 'Select')
  }

  const getDeleteButton = () => {
    return [...document.querySelectorAll('span[data-bloks-name="bk.components.TextSpan"]')]
      .find(el => el.textContent.trim() === 'Delete')
  }

  const deleteSelected = async () => {
    try {
      const deleteBtn = getDeleteButton()
      await clickElement(deleteBtn, '"Delete" button')

      await delay(DELAY_BETWEEN_ACTIONS_MS)

      const confirmBtn = await waitForElement('button[tabindex="0"]', 'Confirm button')
      await clickElement(confirmBtn, '"Confirm" button')

      console.log(`⏳ Waiting ${DELAY_AFTER_DELETE_MS}ms for page to reload...`)
      await delay(DELAY_AFTER_DELETE_MS)

    } catch (err) {
      console.error('❌ Deletion failed:', err.message)
      throw err
    }
  }

  const waitForSelectButtonWithRetry = async () => {
    for (let i = 0; i < SELECT_RETRY_LIMIT; i++) {
      const selectBtn = getSelectButton()
      if (selectBtn) return selectBtn
      console.warn(`⏳ Waiting for "Select" button retry ${i + 1}/${SELECT_RETRY_LIMIT}...`)
      await delay(SELECT_RETRY_DELAY)
    }
    throw new Error('❌ "Select" button not found after retries')
  }

  const run = async () => {
    try {
      console.log('🚀 Starting comment deletion...')

      while (true) {
        let selectBtn = getSelectButton()
        if (!selectBtn) {
          console.warn('⚠️ "Select" button not found initially, retrying...')
          selectBtn = await waitForSelectButtonWithRetry()
        }

        await clickElement(selectBtn, '"Select" button')
        await delay(DELAY_AFTER_SELECT_CLICK_MS)

        const checkboxes = getCheckboxes()
        console.log(`📦 Found ${checkboxes.length} comment checkboxes`)

        if (checkboxes.length === 0) {
          console.log('🚫 No more comments to delete.')
          break
        }

        for (let i = 0; i < Math.min(DELETION_BATCH_SIZE, checkboxes.length); i++) {
          await clickElement(checkboxes[i], `checkbox #${i + 1}`)
          await delay(DELAY_BETWEEN_CLICKS_MS)
        }

        await delay(DELAY_BETWEEN_ACTIONS_MS)
        await deleteSelected()
        await delay(DELAY_BETWEEN_ACTIONS_MS)
      }

      console.log('✅ Done! All visible comments processed.')

    } catch (err) {
      console.error('💥 Fatal error:', err.message)
    }
  }

  await run()
})()