import { Route, Switch } from 'wouter';
import { AuthProvider }     from '@/contexts/AuthContext';
import { LanguageProvider } from '@/contexts/LanguageContext';
import Home  from '@/pages/Home';
import Admin from '@/pages/Admin';

function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <Switch>
          <Route path="/admin" component={Admin} />
          <Route path="/"      component={Home}  />
        </Switch>
      </AuthProvider>
    </LanguageProvider>
  );
}

export default App;
