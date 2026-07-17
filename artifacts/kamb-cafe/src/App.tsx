import { useEffect } from 'react';
import Home from '@/pages/Home';

function App() {
  useEffect(() => {
    document.documentElement.dir = 'rtl';
    document.documentElement.lang = 'ar';
  }, []);
  return <Home />;
}

export default App;
