import json, subprocess, sys, os
def q(sql, local=False):
    if local:
        env={k:v for k,v in os.environ.items() if k not in("PGPASSWORD","PGSSLMODE","PGHOST","PGPORT","PGUSER","PGDATABASE")}
        cmd=["psql","-h","/tmp/pgtest","-p","55432","-U","postgres","-d","postgres","-AtX","-c",f"select coalesce(json_agg(_r),'[]') from ({sql}) _r"]
    else:
        env=os.environ; cmd=["psql","-AtX","-c",f"select coalesce(json_agg(_r),'[]') from ({sql}) _r"]
    r=subprocess.run(cmd,capture_output=True,text=True,env=env)
    if r.returncode: sys.exit(r.stderr)
    return json.loads(r.stdout)
def catalog(local=False):
    Q=lambda s:q(s,local)
    c={}
    c["enums"]=Q("select t.typname, array_agg(e.enumlabel order by e.enumsortorder) labels from pg_type t join pg_enum e on e.enumtypid=t.oid join pg_namespace n on n.oid=t.typnamespace where n.nspname='public' group by 1 order by 1")
    c["cols"]=Q("""select c.relname t, a.attname col, format_type(a.atttypid,a.atttypmod) typ, a.attnotnull nn, pg_get_expr(d.adbin,d.adrelid) def, a.attidentity ident, a.attgenerated gen
      from pg_class c join pg_namespace n on n.oid=c.relnamespace join pg_attribute a on a.attrelid=c.oid and a.attnum>0 and not a.attisdropped
      left join pg_attrdef d on d.adrelid=c.oid and d.adnum=a.attnum where n.nspname='public' and c.relkind='r' order by c.relname,a.attnum""")
    c["cons"]=Q("""select c.relname t, k.conname, k.contype, pg_get_constraintdef(k.oid) def from pg_constraint k join pg_class c on c.oid=k.conrelid join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r' order by case k.contype when 'p' then 1 when 'u' then 2 when 'c' then 3 else 4 end, c.relname, k.conname""")
    c["idx"]=Q("""select i.tablename t, i.indexname, i.indexdef from pg_indexes i where i.schemaname='public' and not exists (select 1 from pg_constraint k join pg_class ic on ic.oid=k.conindid where ic.relname=i.indexname) order by 1,2""")
    c["funcs"]=Q("""select p.proname, pg_get_function_identity_arguments(p.oid) args, pg_get_functiondef(p.oid) def, coalesce(p.proacl::text,'') acl from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.prokind='f' and not exists (select 1 from pg_depend d where d.objid=p.oid and d.deptype='e') order by 1,2""")
    c["trig"]=Q("""select n.nspname s, c.relname t, tg.tgname, pg_get_triggerdef(tg.oid) def from pg_trigger tg join pg_class c on c.oid=tg.tgrelid join pg_namespace n on n.oid=c.relnamespace join pg_proc p on p.oid=tg.tgfoid join pg_namespace pn on pn.oid=p.pronamespace where not tg.tgisinternal and pn.nspname='public' order by 1,2,3""")
    c["rls"]=Q("select c.relname t, c.relrowsecurity rls, c.relforcerowsecurity force from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r' order by 1")
    c["pol"]=Q("select schemaname s, tablename t, policyname, permissive, roles::text[] roles, cmd, qual, with_check from pg_policies where schemaname='public' or (schemaname='storage' and tablename='objects') order by 1,2,3")
    c["grants"]=Q("select c.relname t, r.rolname grantee, array_agg(a.privilege_type order by a.privilege_type) privs from pg_class c join pg_namespace n on n.oid=c.relnamespace, aclexplode(c.relacl) a join pg_roles r on r.oid=a.grantee where n.nspname='public' and c.relkind='r' and r.rolname in ('anon','authenticated','service_role') group by 1,2 order by 1,2")
    c["seqgrants"]=Q("select c.relname seq, coalesce(c.relacl::text,'') acl from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='S' order by 1")
    c["views"]=Q("select c.relname, c.relkind::text k from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind in ('v','m') order by 1")
    c["buckets"]=Q("select id, name, public, file_size_limit, allowed_mime_types from storage.buckets order by 1")
    return c
if __name__=="__main__":
    json.dump(catalog(len(sys.argv)>2), open(sys.argv[1],"w"), indent=1)
