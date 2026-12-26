import type { Metadata } from "next"

import { ToggleableEmail } from "../about/toggleable-email"

export const metadata: Metadata = {
  title: "Privacy Policy",
}

export default function PrivacyPage() {
  return (
    <article className="space-y-5 [&_p]:container-md [&_p]:text-[105%]">
      <h1 className="container-md text-xl font-bold">Privacy Policy</h1>
      <p>
        This policy covers the personal tools I run that connect to Google accounts, such as file
        sync and workflow automation. I built them for my own use.
      </p>
      <p>
        A tool reads or changes Google data only within the access you approve, and only to do its
        job. The data and access tokens stay with Google and on machines and services that I use to
        run the tool. I do not sell them or use them for advertising.
      </p>
      <p>
        You can remove access at any time in your Google Account under third-party connections. To
        ask a question or have data deleted, email me: <ToggleableEmail />.
      </p>
    </article>
  )
}
