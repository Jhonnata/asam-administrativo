<?php

/*
 * Dados descartáveis do teste ao vivo do processo seletivo, no banco de homologação.
 * Roda por `php artisan tinker <este arquivo>`, na pasta da API.
 *   E2E_ACTION=create  cria a conta de teste (senha em E2E_PASSWORD) e os candidatos
 *   E2E_ACTION=start   põe os processos desta rodada "em andamento" (no sistema é a tarefa agendada que faz isso)
 *   E2E_ACTION=destroy apaga tudo que tem a marca desta rodada (E2E_RUN)
 * Tudo é marcado com a rodada: nomes "E2E-<run> ..." e e-mails "e2e.<run>.*@example.test".
 */

use App\Models\Applicant;
use App\Models\RefreshToken;
use App\Support\Cpf;
use Database\Factories\UserFactory;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;

$run = (string) getenv('E2E_RUN');

if (! preg_match('/^[a-z0-9]{6,20}$/', $run)) {
    throw new InvalidArgumentException('E2E_RUN inválido.');
}

$name = "E2E-{$run}";
$mail = "e2e.{$run}.";

if (getenv('E2E_ACTION') === 'create') {
    $user = UserFactory::new()->withLegacyProfile('COO', ['read', 'write', 'update', 'delete', 'approve'])->create([
        'name' => "{$name} Equipe",
        'email' => "{$mail}equipe@example.test",
        'password' => Hash::make((string) getenv('E2E_PASSWORD')),
    ]);
    $modules = [
        'selection-processes' => ['view', 'create', 'update', 'delete', 'approve'],
        'admission-processes' => ['view', 'create', 'update'],
        'interviews' => ['view', 'create', 'update', 'delete'],
        'apprentices' => ['view', 'create', 'update'],
        'assessments' => ['view'],
        'personality-tests' => ['view'],
    ];
    foreach ($modules as $module => $actions) {
        foreach ($actions as $action) {
            DB::table('access_user_permissions')->insert([
                'user_id' => $user->id,
                'module_id' => DB::table('access_modules')->where('key', $module)->value('id'),
                'action_id' => DB::table('access_actions')->where('key', $action)->value('id'),
            ]);
        }
    }

    $cpf = function (): string {
        $digits = (string) random_int(100000000, 899999999);
        for ($length = 9; $length < 11; $length++) {
            $sum = 0;
            for ($index = 0; $index < $length; $index++) {
                $sum += (int) $digits[$index] * ($length + 1 - $index);
            }
            $digits .= (10 * $sum) % 11 % 10;
        }

        return Cpf::format($digits);
    };
    $people = [];
    foreach (['ANA' => 'F', 'BRUNO' => 'M', 'CARLA' => 'F'] as $first => $gender) {
        $person = Applicant::factory()->create(['name' => "{$name} {$first}", 'email' => $mail.strtolower($first).'@example.test', 'gender' => $gender, 'cpf' => $cpf()]);
        DB::table('applicant')->where('id', $person->id)->update(['birthdate' => '2008-03-10']);
        $people[] = ['name' => "{$name} {$first}", 'cpf' => $person->cpf, 'email' => $person->email, 'gender' => $gender];
    }

    echo 'FIXTURE:'.json_encode(['email' => $user->email, 'applicants' => $people, 'newCpf' => $cpf()])."\n";

    return;
}

if (getenv('E2E_ACTION') === 'start') {
    echo 'FIXTURE:'.json_encode(['started' => DB::table('selection_process')->where('name', 'like', "{$name}%")->update(['currentStatus' => 'inProgress'])])."
";

    return;
}

$removed = DB::transaction(function () use ($name, $mail): array {
    $processes = DB::table('selection_process')->where('name', 'like', "{$name}%")->pluck('id');
    $applicants = DB::table('applicant')->where('email', 'like', "{$mail}%@example.test")->pluck('id');
    $users = DB::table('user')->where('email', 'like', "{$mail}%@example.test")->pluck('id');
    $numbers = DB::table('enrollment')->whereIn('selection_process', $processes)->orWhereIn('applicant', $applicants)->pluck('enroll');
    $apprentices = DB::table('apprentice')->whereIn('applicant', $applicants)->pluck('id');
    $admissions = DB::table('admission_process')->where('name', 'like', "{$name}%")->pluck('id');
    $steps = DB::table('admission_step')->where('name', 'like', "{$name}%")->pluck('id');

    DB::table('interview')->whereIn('enrollment', $numbers)->orWhereIn('applicant', $applicants)->delete();
    foreach (['knowledge_test_question_answer', 'applicant_knowledge_test_question', 'applicant_knowledge_test', 'personality_answers', 'personality_results', 'personality_test_attempts', 'exam_question_answer'] as $table) {
        if (Schema::hasColumn($table, 'applicant')) {
            DB::table($table)->whereIn('applicant', $applicants)->delete();
        }
    }
    DB::table('asam_enrollment_step_disapproved')->whereIn('enroll', $numbers)->delete();
    DB::table('enrollment_step')->whereIn('enroll', $numbers)->delete();
    DB::table('enrollment')->whereIn('enroll', $numbers)->delete();
    DB::table('selection_process_knowledge_test')->whereIn('selectionProcess', $processes)->delete();
    DB::table('selection_process_personality_test')->whereIn('selectionProcess', $processes)->delete();
    DB::table('selection_admission_steps')->whereIn('selection_process', $processes)->delete();
    DB::table('selection_process')->whereIn('id', $processes)->delete();
    DB::table('admission_process_step')->whereIn('admission_process', $admissions)->delete();
    DB::table('admission_process')->whereIn('id', $admissions)->delete();
    DB::table('admission_step')->whereIn('id', $steps)->delete();
    DB::table('regions')->where('name', 'like', "{$name}%")->delete();
    DB::table('apprentice_contact')->whereIn('apprentice', $apprentices)->delete();
    DB::table('apprentice_schooling')->whereIn('apprentice', $apprentices)->delete();
    DB::table('apprentice')->whereIn('id', $apprentices)->delete();
    DB::table('applicant_contact')->whereIn('applicant', $applicants)->delete();
    DB::table('applicant')->whereIn('id', $applicants)->delete();
    DB::table('grid_entries')->whereIn('user_id', $users)->delete();
    DB::table('user_preferences')->whereIn('user_id', $users)->delete();
    DB::table('auth_refresh_tokens')->where('subject_type', RefreshToken::SUBJECT_USER)->whereIn('subject_id', $users)->delete();
    DB::table('auth_user_state')->whereIn('user_id', $users)->delete();
    DB::table('access_user_permissions')->whereIn('user_id', $users)->delete();
    DB::table('user_permission')->whereIn('user', $users)->delete();
    DB::table('user')->whereIn('id', $users)->delete();

    return ['processes' => $processes->count(), 'enrollments' => $numbers->count(), 'applicants' => $applicants->count(), 'apprentices' => $apprentices->count(), 'users' => $users->count()];
});

echo 'FIXTURE:'.json_encode($removed)."\n";
