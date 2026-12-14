<?php

/*
 * Dados descartáveis do teste ao vivo do Controle de Faltas, no banco de homologação.
 *   E2E_ACTION=create   conta de teste (senha em E2E_PASSWORD), turma, aprendiz e uma falta lançada
 *   E2E_ACTION=destroy  apaga tudo que tem a marca desta rodada (E2E_RUN)
 */

use App\Models\Apprentice;
use App\Models\RefreshToken;
use App\Models\User;
use Database\Factories\UserFactory;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

$run = (string) getenv('E2E_RUN');

if (! preg_match('/^[a-z0-9]{6,20}$/', $run)) {
    throw new InvalidArgumentException('E2E_RUN inválido.');
}

$name = "E2E-{$run}";
$mail = "e2e.{$run}.";

if (getenv('E2E_ACTION') === 'create') {
    config(['mail.default' => 'log', 'queue.default' => 'sync']);
    $user = UserFactory::new()->withLegacyProfile('COO', ['read', 'write', 'update'])->create(['name' => "{$name} Equipe", 'email' => "{$mail}equipe@example.test", 'password' => Hash::make((string) getenv('E2E_PASSWORD'))]);
    foreach (['classes' => ['view', 'update'], 'apprentices' => ['view'], 'partners' => ['view']] as $module => $actions) {
        foreach ($actions as $action) {
            DB::table('access_user_permissions')->insert([
                'user_id' => $user->id,
                'module_id' => DB::table('access_modules')->where('key', $module)->value('id'),
                'action_id' => DB::table('access_actions')->where('key', $action)->value('id'),
            ]);
        }
    }
    $class = DB::table('class')->insertGetId(['identifier' => "{$name}", 'name' => "{$name} Turma", 'course' => DB::table('course')->value('id'), 'startedAt' => '2026-01-01', 'onlyWithContract' => 1, 'createdBy' => $user->id]);
    $classroom = DB::table('classroom')->insertGetId(['class' => $class, 'subject' => DB::table('subject')->value('id')]);
    $apprentice = Apprentice::factory()->create(['name' => "{$name} APRENDIZ", 'email' => "{$mail}aprendiz@example.test"]);
    DB::table('apprentice_class')->insert(['class' => $class, 'apprentice' => $apprentice->id, 'status' => 'inProgress', 'createdBy' => $user->id]);
    $sheet = DB::table('attendance_sheet')->insertGetId(['classroom' => $classroom, 'title' => "{$name} Aula", 'attendanceDate' => '2026-03-10', 'createdBy' => $user->id, 'createdAt' => now()]);
    DB::table('apprentice_attendance')->insert(['sheet' => $sheet, 'apprentice' => $apprentice->id, 'attendance' => 0, 'notAttend' => 1, 'createdBy' => $user->id, 'createdAt' => now(), 'updatedAt' => now()]);

    echo 'FIXTURE:'.json_encode(['email' => $user->email, 'apprentice' => $apprentice->name, 'turma' => "{$name} Turma"])."\n";

    return;
}

$classes = DB::table('class')->where('name', 'like', "{$name}%")->pluck('id');
$rooms = DB::table('classroom')->whereIn('class', $classes)->pluck('id');
$sheets = DB::table('attendance_sheet')->whereIn('classroom', $rooms)->pluck('id');
$apprentices = DB::table('apprentice')->where('email', 'like', "{$mail}%@example.test")->pluck('id');
$users = User::query()->withTrashed()->where('email', 'like', "{$mail}%@example.test")->pluck('id');
DB::table('apprentice_attendance')->whereIn('sheet', $sheets)->delete();
DB::table('attendance_sheet')->whereIn('id', $sheets)->delete();
DB::table('apprentice_class')->whereIn('class', $classes)->delete();
DB::table('classroom')->whereIn('id', $rooms)->delete();
DB::table('class')->whereIn('id', $classes)->delete();
DB::table('apprentice')->whereIn('id', $apprentices)->delete();
DB::table('grid_entries')->whereIn('user_id', $users)->delete();
DB::table('user_preferences')->whereIn('user_id', $users)->delete();
DB::table('auth_refresh_tokens')->where('subject_type', RefreshToken::SUBJECT_USER)->whereIn('subject_id', $users)->delete();
DB::table('auth_user_state')->whereIn('user_id', $users)->delete();
DB::table('access_user_permissions')->whereIn('user_id', $users)->delete();
DB::table('user_permission')->whereIn('user', $users)->delete();
DB::table('user')->whereIn('id', $users)->delete();

echo 'FIXTURE:'.json_encode(['classes' => $classes->count(), 'apprentices' => $apprentices->count(), 'users' => $users->count()])."\n";
