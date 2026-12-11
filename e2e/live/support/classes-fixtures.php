<?php

/*
 * Dados descartáveis do teste ao vivo de Turmas, no banco de homologação.
 * Roda por `php artisan tinker <este arquivo>`, na pasta da API.
 *   E2E_ACTION=create  cria a conta da equipe, a do professor (senha em E2E_PASSWORD), dois aprendizes e um tema
 *   E2E_ACTION=destroy apaga tudo que tem a marca desta rodada (E2E_RUN), inclusive as turmas que o teste criou
 * Tudo é marcado com a rodada: nomes "E2E-<run> ..." e e-mails "e2e.<run>.*@example.test".
 */

use App\Models\Apprentice;
use App\Models\RefreshToken;
use Database\Factories\UserFactory;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;

$run = (string) getenv('E2E_RUN');

if (! preg_match('/^[a-z0-9]{6,20}$/', $run)) {
    throw new InvalidArgumentException('E2E_RUN inválido.');
}

$name = 'E2E-'.strtoupper($run);
$mail = "e2e.{$run}.";

if (getenv('E2E_ACTION') === 'create') {
    $account = function (string $label, string $profile, array $modules) use ($name, $mail) {
        $user = UserFactory::new()->withLegacyProfile($profile, ['read', 'write', 'update', 'delete', 'approve'])->create([
            'name' => "{$name} {$label}",
            'email' => $mail.strtolower($label).'@example.test',
            'password' => Hash::make((string) getenv('E2E_PASSWORD')),
        ]);
        foreach ($modules as $module => $actions) {
            foreach ($actions as $action) {
                $moduleId = DB::table('access_modules')->where('key', $module)->value('id');
                $actionId = DB::table('access_actions')->where('key', $action)->value('id');
                if ($moduleId !== null && $actionId !== null) {
                    DB::table('access_user_permissions')->insert(['user_id' => $user->id, 'module_id' => $moduleId, 'action_id' => $actionId]);
                }
            }
        }

        return $user;
    };
    $all = ['view', 'create', 'update', 'delete'];
    $staff = $account('Equipe', 'COO', [
        'classes' => $all, 'apprentices' => $all, 'courses' => ['view'], 'class-groups' => ['view'], 'employees' => ['view'],
        'assessments' => ['view'], 'personality-tests' => $all, 'settings' => ['view'],
    ]);
    $teacher = $account('Professor', 'PFR', ['classes' => ['view', 'create'], 'apprentices' => ['view', 'create']]);
    $employee = DB::table('employee')->insertGetId([
        'name' => "{$name} PROFESSOR", 'designation' => 4, 'department' => DB::table('department')->value('id'),
    ]);
    DB::table('user')->where('id', $teacher->id)->update(['employee' => $employee]);

    $people = [];
    foreach (['ANA' => 'F', 'BRUNO' => 'M'] as $first => $gender) {
        $person = Apprentice::factory()->create(['name' => "{$name} {$first}", 'email' => $mail.strtolower($first).'@example.test', 'gender' => $gender]);
        $people[] = ['name' => "{$name} {$first}", 'email' => $person->email];
    }
    $lesson = "{$name} TEMA";
    DB::table('lesson')->insert(['name' => $lesson, 'createdBy' => $staff->id]);

    echo 'FIXTURE:'.json_encode([
        'staff' => $staff->email, 'teacher' => $teacher->email, 'employee' => "{$name} PROFESSOR", 'apprentices' => $people, 'lesson' => $lesson,
        'course' => DB::table('course')->where('id', 42)->value('name'),
    ], JSON_UNESCAPED_UNICODE)."\n";

    return;
}

$removed = DB::transaction(function () use ($name, $mail): array {
    $users = DB::table('user')->where('email', 'like', "{$mail}%@example.test")->pluck('id');
    $apprentices = DB::table('apprentice')->where('email', 'like', "{$mail}%@example.test")->pluck('id');
    $classes = DB::table('class')->where('name', 'like', "{$name}%")->orWhereIn('createdBy', $users)->pluck('id');
    $rooms = DB::table('classroom')->whereIn('class', $classes)->pluck('id');
    $sheets = DB::table('attendance_sheet')->whereIn('classroom', $rooms)->pluck('id');
    $exams = DB::table('exam')->whereIn('class', $classes)->pluck('id');

    $delete = function (string $table, array $where): void {
        foreach ($where as $column => $values) {
            if (Schema::hasColumn($table, $column)) {
                DB::table($table)->whereIn($column, $values)->delete();
            }
        }
    };
    $delete('apprentice_attendance', ['sheet' => $sheets, 'apprentice' => $apprentices]);
    $delete('apprentice_occurrences', ['class' => $classes, 'apprentice' => $apprentices]);
    $delete('apprentice_exam', ['exam' => $exams, 'apprentice' => $apprentices]);
    $delete('exam_question_answer', ['class' => $classes, 'apprentice' => $apprentices]);
    $delete('exam_question', ['exam' => $exams]);
    foreach (['apprentice_knowledge_test_question', 'knowledge_test_question_answer', 'apprentice_knowledge_test', 'personality_answers', 'personality_results'] as $table) {
        $delete($table, ['apprentice' => $apprentices]);
    }
    $delete('personality_test_attempts', ['class' => $classes, 'apprentice' => $apprentices]);
    foreach (['initiation_evaluation', 'initiation_psychosocial', 'certificate_issuance', 'performance', 'apprentice_class_lesson', 'apprentice_class'] as $table) {
        $delete($table, ['class' => $classes, 'apprentice' => $apprentices]);
    }
    $delete('apprentice_classroom', ['classroom' => $rooms, 'apprentice' => $apprentices]);
    $delete('apprentice_schooling', ['apprentice' => $apprentices]);
    foreach (['class_knowledge_test', 'class_assessment', 'contract_class'] as $table) {
        $delete($table, ['class' => $classes]);
    }
    $delete('exam', ['id' => $exams]);
    $delete('attendance_sheet', ['id' => $sheets]);
    $delete('class_lesson', ['class' => $classes]);
    $delete('classroom', ['id' => $rooms]);
    $delete('class', ['id' => $classes]);
    DB::table('lesson')->where('name', 'like', "{$name}%")->delete();
    $delete('apprentice_contact', ['apprentice' => $apprentices]);
    $delete('apprentice', ['id' => $apprentices]);
    $delete('grid_entries', ['user_id' => $users]);
    $delete('user_preferences', ['user_id' => $users]);
    DB::table('auth_refresh_tokens')->where('subject_type', RefreshToken::SUBJECT_USER)->whereIn('subject_id', $users)->delete();
    $delete('auth_user_state', ['user_id' => $users]);
    $delete('access_user_permissions', ['user_id' => $users]);
    $delete('user_permission', ['user' => $users]);
    $delete('user', ['id' => $users]);
    DB::table('employee')->where('name', 'like', "{$name}%")->delete();

    return ['classes' => $classes->count(), 'sheets' => $sheets->count(), 'exams' => $exams->count(), 'apprentices' => $apprentices->count(), 'users' => $users->count()];
});

echo 'FIXTURE:'.json_encode($removed)."\n";
