import React, { useEffect, useState } from 'react';
import Landing from './Landing';
import WorkspacePicker from './WorkspacePicker';

// Two distinct pages: the ObulamuLink landing page and the workspace chooser.
// Hash routing keeps them shareable/refreshable without adding a router dependency.
const currentPage = () => (window.location.hash === '#/workspaces' ? 'workspaces' : 'landing');

export default function Login() {
  const [page, setPage] = useState(currentPage);

  useEffect(() => {
    const onHashChange = () => setPage(currentPage());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  return page === 'workspaces' ? <WorkspacePicker /> : <Landing />;
}
