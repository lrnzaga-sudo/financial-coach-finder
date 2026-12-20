/* Draft legal content. Replace [bracketed] placeholders and have a lawyer review
   before launch. Each document is rendered by the Legal page. */

export const LAST_UPDATED = "December 16, 2026";
export const COMPANY = "[Company name]";
export const CONTACT_EMAIL = "[contact@yourdomain.com]";

export const LEGAL_DOCS = {
  terms: {
    title: "Terms of Service",
    sections: [
      {
        heading: "1. Acceptance of these terms",
        body: [
          `By using CoachFinder, operated by ${COMPANY}, you agree to these Terms of Service. If you don't agree, please don't use the site.`,
        ],
      },
      {
        heading: "2. What CoachFinder does",
        body: [
          "CoachFinder is a directory that helps people find financial coaches and send them messages. We are not a party to any agreement you make with a coach, and we don't provide financial advice ourselves.",
        ],
      },
      {
        heading: "3. Using the site",
        body: [
          "You agree to provide accurate information when you send a message or apply to be a coach. You agree not to use the site to send spam, harass anyone, or post false information.",
        ],
      },
      {
        heading: "4. Coach listings",
        body: [
          "Coaches are independent. We review applications and check credentials, but we don't control how coaches work with clients or guarantee their results. Coaches set their own rates and availability.",
        ],
      },
      {
        heading: "5. No guarantee",
        body: [
          "The site and its content are provided as is. We don't guarantee that every listing is accurate or current, or that any coach will meet your goals.",
        ],
      },
      {
        heading: "6. Limitation of liability",
        body: [
          `To the extent the law allows, ${COMPANY} is not liable for losses that come from your decisions about money or from your dealings with a coach.`,
        ],
      },
      {
        heading: "7. Changes to these terms",
        body: [
          "We may update these terms. When we do, we'll change the date at the top of this page. Continued use of the site means you accept the new terms.",
        ],
      },
      {
        heading: "8. Contact",
        body: [`Questions about these terms? Email ${CONTACT_EMAIL}.`],
      },
    ],
  },

  privacy: {
    title: "Privacy Policy",
    sections: [
      {
        heading: "1. What we collect",
        body: [
          "When you message a coach, we collect your name, email address, and message. When you apply to be a coach, we collect your contact details, credential information, rates, and profile details. We may also collect basic technical data, such as your browser type, to keep the site working.",
        ],
      },
      {
        heading: "2. How we use your information",
        body: [
          "We use your information to deliver your message to the coach, to review coach applications, to keep the site secure, and to improve the service. We don't sell your personal information.",
        ],
      },
      {
        heading: "3. Who sees your information",
        body: [
          "Your name, email address, and message are shared with the coach you contact so they can reply. Your email address is never published on the site. We use service providers, such as hosting and email delivery, who handle data on our behalf under contract.",
        ],
      },
      {
        heading: "4. Coach applications",
        body: [
          "Application details are reviewed by our team before a profile is published. Profile information you choose to publish, such as your name, photo, bio, and rates, is visible to anyone who visits the directory.",
        ],
      },
      {
        heading: "5. How long we keep data",
        body: [
          "We keep messages and applications only as long as needed for the purposes above, or as required by law. You can ask us to delete your data at any time.",
        ],
      },
      {
        heading: "6. Your choices",
        body: [
          `You can ask to see, correct, or delete the personal information we hold about you by emailing ${CONTACT_EMAIL}.`,
        ],
      },
      {
        heading: "7. Security",
        body: [
          "We use reasonable safeguards to protect your information. No internet service can guarantee complete security, so please share only what you need.",
        ],
      },
      {
        heading: "8. Changes and contact",
        body: [
          `We may update this policy and will change the date above when we do. Questions? Email ${CONTACT_EMAIL}.`,
        ],
      },
    ],
  },

  disclaimer: {
    title: "Disclaimer",
    sections: [
      {
        heading: "Coaches don't give regulated financial advice",
        body: [
          "Financial coaches listed on CoachFinder provide education, goal setting, and general guidance. Unless a coach tells you otherwise in writing and is licensed to do so, they are not providing personalized investment, legal, tax, or insurance advice.",
        ],
      },
      {
        heading: "Information on this site is general",
        body: [
          "Articles, FAQs, and other content are for general information only. They don't take your personal situation into account and shouldn't be the only basis for a financial decision.",
        ],
      },
      {
        heading: "Your decisions are your own",
        body: [
          "You're responsible for the financial decisions you make. Before acting on something that involves significant money, consider speaking with a licensed professional, such as a Certified Financial Planner or an attorney, who can review your full situation.",
        ],
      },
      {
        heading: "No endorsement or guarantee",
        body: [
          "Listing on CoachFinder isn't an endorsement of a coach's results. Past outcomes don't predict future ones. We don't guarantee that any coach will help you reach your goals.",
        ],
      },
      {
        heading: "Credentials",
        body: [
          "We check credentials when we review applications, but credentials can change. You can verify a coach's current status directly with the issuing organization.",
        ],
      },
    ],
  },
};