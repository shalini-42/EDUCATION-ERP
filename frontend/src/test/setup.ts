import '@testing-library/jest-dom/vitest'
import { configure } from '@testing-library/react'

// Route modules load lazily, and the first import in jsdom can take over a second.
configure({ asyncUtilTimeout: 5000 })
