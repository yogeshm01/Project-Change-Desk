import {current} from '@/lib/session'
import {db} from '@/lib/db'
export default async function Page(){
const u=await current()
if(!u)return <main>Sign in</main>
return <main>{u.tenant.name} {(await db.project.findMany({where:{org:u.org}})).map(p=>p.name)}</main>
}
