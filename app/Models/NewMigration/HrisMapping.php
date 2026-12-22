<?php

namespace App\Models\NewMigration;

use App\Models\Departement;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class HrisMapping extends Model
{
    protected $table = 'hris_mappings';

    protected $fillable = [
        'mapping_type',
        'hris_ref_id',
        'hris_label',
        'iav_unit',
        'iav_jenjang',
        'iav_dept_id',
        'iav_departemen',
        'iav_default_role',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'hris_ref_id' => 'integer',
            'iav_dept_id' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    public function departement(): BelongsTo
    {
        return $this->belongsTo(Departement::class, 'iav_dept_id');
    }
}
