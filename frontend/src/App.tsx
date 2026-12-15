import { I18nProvider } from './i18n'
import { ContentProvider } from './content'
import { SmoothScroll } from './lib/smooth'
import { Cursor } from './components/Cursor'
import { Navbar } from './components/Navbar'
import { Hero } from './sections/Hero'
import { About } from './sections/About'
import { Experience } from './sections/Experience'
import { Work } from './sections/Work'
import { Stack } from './sections/Stack'
import { Contact } from './sections/Contact'
import { SoftTransitions } from './components/SoftTransitions'
import { VelocityBand } from './components/VelocityBand'

export default function App() {
  return (
    <ContentProvider>
    <I18nProvider>
      <SmoothScroll>
        <div>
          <Cursor />
          <Navbar />
          <SoftTransitions />
          <main id="main">
            <Hero />
            <About />
            <Experience />
            <VelocityBand words={['AI Agents', 'Full-Stack', 'Software Architecture', 'SaaS']} />
            <Work />
            <Stack />
            <Contact />
          </main>
        </div>
      </SmoothScroll>
    </I18nProvider>
    </ContentProvider>
  )
}
