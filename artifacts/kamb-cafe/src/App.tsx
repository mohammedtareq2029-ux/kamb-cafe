import { useEffect } from 'react';
import { Route, Switch } from 'wouter';
import { AuthProvider } from '@/contexts/AuthContext';
import Home  from '@/pages/Home';
import Admin from '@/pages/Admin';

function App() {
  useEffect(() => {
    document.documentElement.dir = 'rtl';
    document.documentElement.lang = 'ar';
  }, []);

  return (
    <AuthProvider>
      <Switch>
        <Route path="/admin" component={Admin} />
        <Route path="/"      component={Home}  />
      </Switch>
    </AuthProvider>
  );
}

export default App;
