<?php

namespace App\Models;

use App\Traits\AuditableModel;

use Illuminate\Database\Eloquent\Model;

class KategoriProgramKerja extends Model
{
    use AuditableModel;
    protected $fillable = ['name'];

    public function leadMeasures()
    {
        return $this->hasMany(LeadMeasure::class);
    }
}
