import React, { useEffect, useState } from 'react';
import Landing from './Landing';
import WorkspacePicker from './WorkspacePicker';
import {
  AboutPage, ContactPage, HowPage, PeoplePage, RoadmapPage, SafetyPage, WhyPage,
} from './site/InfoPages';

// Shareable, refreshable pages without adding a router dependency.
const PAGES = {
  '#/': Landing,
  '#/workspaces': WorkspacePicker,
  '#/about': AboutPage,
  '#/why': WhyPage,
  '#/how-it-works': HowPage,
  '#/people': PeoplePage,
  '#/roadmap': RoadmapPage,
  '#/safety': SafetyPage,
  '#/contact': ContactPage,
};

export default function Login() {
  // Store the hash string, not a component. Passing a component function to a
  // state setter makes React treat it as an updater and call it as a function.
  const [route, setRoute] = useState(() => window.location.hash);

  useEffect(() => {
    const onHashChange = () => setRoute(window.location.hash);
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const Page = PAGES[route] || Landing;
  return <Page />;
}
