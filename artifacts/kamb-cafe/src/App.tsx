import { useEffect } from 'react';
import { Route, Switch } from 'wouter';
import Home  from '@/pages/Home';
import Admin from '@/pages/Admin';

function App() {
  useEffect(() => {
    document.documentElement.dir = 'rtl';
    document.documentElement.lang = 'ar';
  }, []);

  return (
    <Switch>
      <Route path="/admin" component={Admin} />
      <Route path="/"      component={Home}  />
    </Switch>
  );
}

export default App;
