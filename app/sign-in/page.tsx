import {authConfigured,googleSignInConfigured} from '../../lib/auth';
import SignInForm from './sign-in-form';
export const dynamic='force-dynamic';
export default async function SignInPage(){return <SignInForm configured={authConfigured()} google={googleSignInConfigured()} local={process.env.NODE_ENV==='development'}/>}
