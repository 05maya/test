import { db } from "@/lib/db";
import { ROLE_LABEL } from "@/lib/auth";
import { createStudentsBulk, createUser, linkParent, unlinkParent, updateUser } from "../actions";

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ ok?: string; bad?: string }> }) {
  const sp = await searchParams;
  const users = await db.user.findMany({ orderBy: [{ role: "asc" }, { name: "asc" }], include: { children: { include: { child: true } } } });
  const students = users.filter((u) => u.role === "STUDENT");
  const parents = users.filter((u) => u.role === "PARENT");
  return (
    <>
      {sp.ok !== undefined && (
        <p className="card" role="status">
          학생 {sp.ok}명을 등록했습니다.
          {sp.bad ? ` 등록하지 못한 항목: ${sp.bad} (아이디 형식·중복·비밀번호 6자 미만을 확인하세요.)` : ""}
        </p>
      )}
      <section className="card">
        <h3>학생 계정 한꺼번에 등록</h3>
        <p className="muted">아이디는 관리자가 직접 정해 줍니다. 한 줄에 한 명씩 <code>아이디,이름,초기비밀번호,학년,학교,수업반</code> 순서로 쓰세요(학년·학교·수업반은 생략 가능). 아이디는 영문 소문자·숫자·밑줄 3~20자예요. 비밀번호는 학생에게 직접 전달하고, 처음 로그인한 뒤 바꾸도록 안내하세요.</p>
        <form action={createStudentsBulk}>
          <textarea name="lines" rows={5} placeholder={"est001,김민준,초기비번1234,고1,EST고,A반\nest002,이서연,초기비번5678,고2"} required />
          <p><button>학생 등록</button></p>
        </form>
      </section>
      <section className="card">
        <h3>계정 등록</h3>
        <form action={createUser}>
          <div className="row">
            <div><label>아이디</label><input name="username" required /></div>
            <div><label>이름</label><input name="name" required /></div>
            <div><label>초기 비밀번호(6자 이상)</label><input name="password" type="password" minLength={6} required /></div>
            <div>
              <label>역할</label>
              <select name="role" defaultValue="STUDENT">
                {Object.entries(ROLE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
          </div>
          <div className="row">
            <div><label>학년</label><input name="grade" placeholder="고1" /></div>
            <div><label>학교</label><input name="school" /></div>
            <div><label>수업반</label><input name="classGroup" /></div>
          </div>
          <p><button>등록</button></p>
        </form>
      </section>

      <section className="card">
        <h3>학부모–자녀 연결</h3>
        <form action={linkParent} className="row">
          <div><label>학부모</label><select name="parentId">{parents.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.username})</option>)}</select></div>
          <div><label>자녀(학생)</label><select name="childId">{students.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.username})</option>)}</select></div>
          <div><button>연결</button></div>
        </form>
        <ul>
          {parents.flatMap((p) => p.children.map((l) => (
            <li key={l.id}>
              {p.name} → {l.child.name}
              <form action={unlinkParent} style={{ display: "inline" }}>
                <input type="hidden" name="id" value={l.id} /> <button className="ghost">해제</button>
              </form>
            </li>
          )))}
        </ul>
      </section>

      <section className="card">
        <h3>계정 목록</h3>
        {users.map((u) => (
          <details key={u.id}>
            <summary>
              <strong>{u.name}</strong> <span className="badge">{ROLE_LABEL[u.role]}</span>
              <span className="muted">{u.username} {u.active ? "" : "· 비활성"} {[u.school, u.grade, u.classGroup].filter(Boolean).join(" · ")}</span>
            </summary>
            <form action={updateUser}>
              <input type="hidden" name="id" value={u.id} />
              <div className="row">
                <div><label>이름</label><input name="name" defaultValue={u.name} required /></div>
                <div><label>학년</label><input name="grade" defaultValue={u.grade ?? ""} /></div>
                <div><label>학교</label><input name="school" defaultValue={u.school ?? ""} /></div>
                <div><label>수업반</label><input name="classGroup" defaultValue={u.classGroup ?? ""} /></div>
                <div><label>새 비밀번호(선택)</label><input name="password" type="password" /></div>
              </div>
              <p><label style={{ display: "inline" }}><input type="checkbox" name="active" defaultChecked={u.active} style={{ width: "auto" }} /> 활성</label> <button>저장</button></p>
            </form>
          </details>
        ))}
      </section>
    </>
  );
}
